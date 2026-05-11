import io
import json
import os
import re
import subprocess
from dataclasses import dataclass
from pathlib import Path
from typing import Protocol

import structlog

logger = structlog.get_logger()


@dataclass
class Table:
    page: int
    headers: list[str]
    rows: list[list[str]]


@dataclass
class Page:
    page_number: int
    text: str


@dataclass
class ParseResult:
    text: str
    tables: list[Table]
    pages: list[Page]


class Parser(Protocol):
    def can_parse(self, file_type: str) -> bool:
        ...

    def parse(self, content: bytes, filename: str = "") -> ParseResult:
        ...


class MinerUOpenAPIParser:
    """使用 mineru-open-api CLI 调用远程/本地 API 解析文档。

    支持 PDF、图片、Word、PPT、HTML 等格式。通过 --stdin 从内存传入文件内容，
    无需预先落盘。使用 --format json 获取结构化数据，提取分页文本和表格。

    需预先安装 CLI 工具并配置 API Token：
        pip install mineru-open-api
        mineru-open-api config --token <YOUR_TOKEN>
    """

    SUPPORTED_TYPES = {
        ".pdf",
        ".png",
        ".jpg",
        ".jpeg",
        ".doc",
        ".docx",
        ".ppt",
        ".pptx",
        ".html",
    }

    def can_parse(self, file_type: str) -> bool:
        return file_type.lower() in self.SUPPORTED_TYPES

    @staticmethod
    def _parse_html_table(html: str) -> tuple[list[str], list[list[str]]]:
        """从 MinerU JSON 的 table_body HTML 中提取表头和行数据。"""
        rows: list[list[str]] = []
        for tr_match in re.finditer(r"<tr>(.*?)</tr>", html, re.DOTALL):
            tr_content = tr_match.group(1)
            cells: list[str] = []
            for cell_match in re.finditer(r"<t[hd][^>]*>(.*?)</t[hd]>", tr_content, re.DOTALL):
                cell_html = cell_match.group(1)
                cell_text = re.sub(r"<[^>]+>", "", cell_html).strip()
                cells.append(cell_text)
            if cells:
                rows.append(cells)

        if not rows:
            return [], []
        return rows[0], rows[1:]

    def parse(self, content: bytes, filename: str = "") -> ParseResult:
        ext = Path(filename).suffix.lower() or ".pdf"
        stdin_name = Path(filename).name or f"document{ext}"
        if not Path(stdin_name).suffix:
            stdin_name = f"{stdin_name}{ext}"

        cmd = [
            "mineru-open-api",
            "extract",
            "--stdin",
            "--stdin-name",
            stdin_name,
            "--format",
            "json",
            "--language",
            "ch",
        ]

        try:
            proc = subprocess.run(
                cmd,
                input=content,
                capture_output=True,
                timeout=300,
            )
        except FileNotFoundError as e:
            logger.warning("mineru_open_api_cli_not_found")
            raise

        if proc.returncode != 0:
            stderr = proc.stderr.decode("utf-8", errors="ignore")
            raise RuntimeError(f"mineru-open-api failed (code={proc.returncode}): {stderr}")

        stdout_text = proc.stdout.decode("utf-8", errors="ignore")
        try:
            data = json.loads(stdout_text)
        except json.JSONDecodeError as e:
            raise RuntimeError(f"mineru-open-api returned invalid JSON: {e}")

        pages_dict: dict[int, list[str]] = {}
        tables: list[Table] = []
        text_parts: list[str] = []

        for item in data:
            item_type = item.get("type")
            page_idx = item.get("page_idx", 0)
            page_num = page_idx + 1

            if item_type == "text":
                text = item.get("text", "")
                if text.strip():
                    pages_dict.setdefault(page_num, []).append(text)
                    text_parts.append(text)
            elif item_type == "table":
                table_body = item.get("table_body", "")
                headers, rows = self._parse_html_table(table_body)
                tables.append(Table(page=page_num, headers=headers, rows=rows))

                caption = " ".join(item.get("table_caption", []))
                footnote = " ".join(item.get("table_footnote", []))
                table_text_parts: list[str] = []
                if caption:
                    table_text_parts.append(caption)
                if headers:
                    table_text_parts.append(" | ".join(headers))
                for row in rows:
                    table_text_parts.append(" | ".join(row))
                if footnote:
                    table_text_parts.append(footnote)

                table_text = "\n".join(table_text_parts)
                text_parts.append(table_text)
                pages_dict.setdefault(page_num, []).append(table_text)

        pages = [
            Page(page_number=pnum, text="\n".join(parts))
            for pnum, parts in sorted(pages_dict.items())
        ]

        return ParseResult(
            text="\n\n".join(text_parts),
            tables=tables,
            pages=pages,
        )


class MinerUParser:
    """使用 MinerU (magic-pdf) SDK 解析 PDF 文档。

    MinerU 针对中文工业文档（含表格、公式、扫描件）提供高精度解析，
    在石化行业的工艺路线、设备清单等文档解析上质量显著优于传统解析器。

    安装: pip install magic-pdf[full] 或 pip install mineru[all]
    模型下载: magic-pdf-models-download（首次使用需下载模型权重）
    配置文件: ~/.magic-pdf/magic-pdf.json
    """

    def can_parse(self, file_type: str) -> bool:
        return file_type in {".pdf"}

    def parse(self, content: bytes, filename: str = "") -> ParseResult:
        try:
            from magic_pdf.data.data_reader_writer import FileBasedDataWriter
            from magic_pdf.model.doc_analyze_by_custom_model import doc_analyze
            from magic_pdf.pipe.UNIPipe import UNIPipe
        except ImportError:
            logger.warning("magic_pdf_not_installed")
            raise

        import tempfile
        from pathlib import Path

        with tempfile.TemporaryDirectory() as tmpdir:
            image_dir = Path(tmpdir) / "images"
            image_dir.mkdir(parents=True, exist_ok=True)

            image_writer = FileBasedDataWriter(str(image_dir))

            # 模型推理：OCR + 布局分析
            model_list = doc_analyze(content)

            # 创建并执行解析管道
            pipe = UNIPipe(content, model_list, image_writer)
            pipe.pipe_classify()
            pipe.pipe_parse()

            # 生成 Markdown（包含表格、公式、图片引用等）
            md_content = pipe.pipe_mk_markdown(str(image_dir))

            # 尝试从中间结果提取分页文本
            pages: list[Page] = []
            mid_data = getattr(pipe, "pdf_mid_data", None) or {}
            for page_data in mid_data.get("pdf_info", []):
                page_num = page_data.get("page_no", 0) + 1
                texts: list[str] = []
                for block in page_data.get("preproc_blocks", []):
                    for line in block.get("lines", []):
                        line_text = "".join(
                            span.get("content", "") for span in line.get("spans", [])
                        )
                        if line_text.strip():
                            texts.append(line_text)
                if texts:
                    pages.append(Page(page_number=page_num, text="\n".join(texts)))

            return ParseResult(
                text=md_content,
                tables=[],
                pages=pages,
            )


class PyPDFParser:
    def can_parse(self, file_type: str) -> bool:
        return file_type in {".pdf"}

    def parse(self, content: bytes, filename: str = "") -> ParseResult:
        try:
            from pypdf import PdfReader

            reader = PdfReader(io.BytesIO(content))
            pages: list[Page] = []
            full_text_parts: list[str] = []

            for i, page in enumerate(reader.pages, start=1):
                text = page.extract_text() or ""
                pages.append(Page(page_number=i, text=text))
                full_text_parts.append(text)

            return ParseResult(
                text="\n\n".join(full_text_parts),
                tables=[],
                pages=pages,
            )
        except ImportError:
            logger.warning("pypdf_not_installed")
            raise
        except Exception as e:
            logger.error("pypdf_parse_failed", error=str(e))
            raise


class PDFPlumberParser:
    def can_parse(self, file_type: str) -> bool:
        return file_type in {".pdf"}

    def parse(self, content: bytes, filename: str = "") -> ParseResult:
        try:
            import pdfplumber

            pages: list[Page] = []
            tables: list[Table] = []
            full_text_parts: list[str] = []

            with pdfplumber.open(io.BytesIO(content)) as pdf:
                for i, page in enumerate(pdf.pages, start=1):
                    text = page.extract_text() or ""
                    pages.append(Page(page_number=i, text=text))
                    full_text_parts.append(text)

                    # Extract tables
                    page_tables = page.extract_tables()
                    for table_data in page_tables:
                        if table_data and len(table_data) > 1:
                            headers = [str(h) if h else "" for h in table_data[0]]
                            rows = [
                                [str(cell) if cell else "" for cell in row]
                                for row in table_data[1:]
                            ]
                            tables.append(Table(page=i, headers=headers, rows=rows))

            return ParseResult(
                text="\n\n".join(full_text_parts),
                tables=tables,
                pages=pages,
            )
        except ImportError:
            logger.warning("pdfplumber_not_installed")
            raise
        except Exception as e:
            logger.error("pdfplumber_parse_failed", error=str(e))
            raise


class MarkItDownParser:
    def can_parse(self, file_type: str) -> bool:
        return file_type in {".pdf", ".docx", ".doc", ".xlsx", ".xls"}

    def parse(self, content: bytes, filename: str = "") -> ParseResult:
        try:
            from markitdown import MarkItDown

            md = MarkItDown()
            ext = os.path.splitext(filename)[1].lower() or ".pdf"
            result = md.convert_stream(
                io.BytesIO(content),
                file_extension=ext,
            )

            return ParseResult(
                text=result.text_content,
                tables=[],
                pages=[],
            )
        except ImportError:
            logger.warning("markitdown_not_installed")
            raise
        except Exception as e:
            logger.error("markitdown_parse_failed", error=str(e))
            raise


class UnstructuredParser:
    def can_parse(self, file_type: str) -> bool:
        return file_type in {".pdf", ".docx", ".doc", ".xlsx", ".xls"}

    def parse(self, content: bytes, filename: str = "") -> ParseResult:
        try:
            from unstructured.partition.auto import partition

            elements = partition(file=io.BytesIO(content), filename=filename)

            text_parts: list[str] = []
            for element in elements:
                text = str(element)
                if text.strip():
                    text_parts.append(text)

            return ParseResult(
                text="\n\n".join(text_parts),
                tables=[],
                pages=[],
            )
        except ImportError:
            logger.warning("unstructured_not_installed")
            raise
        except Exception as e:
            logger.error("unstructured_parse_failed", error=str(e))
            raise


class ExcelParser:
    def can_parse(self, file_type: str) -> bool:
        return file_type in {".xlsx", ".xls"}

    def parse(self, content: bytes, filename: str = "") -> ParseResult:
        try:
            import openpyxl

            wb = openpyxl.load_workbook(io.BytesIO(content), data_only=True)
            text_parts: list[str] = []
            tables: list[Table] = []

            for sheet_idx, sheet in enumerate(wb.worksheets, start=1):
                sheet_text = [f"Sheet: {sheet.title}"]
                headers: list[str] = []
                rows: list[list[str]] = []

                for row_idx, row in enumerate(sheet.iter_rows(values_only=True)):
                    row_values = [str(cell) if cell is not None else "" for cell in row]
                    if row_idx == 0:
                        headers = row_values
                    else:
                        rows.append(row_values)
                    sheet_text.append(" | ".join(row_values))

                text_parts.append("\n".join(sheet_text))
                if headers:
                    tables.append(Table(page=sheet_idx, headers=headers, rows=rows))

            return ParseResult(
                text="\n\n".join(text_parts),
                tables=tables,
                pages=[],
            )
        except ImportError:
            logger.warning("openpyxl_not_installed")
            raise
        except Exception as e:
            logger.error("excel_parse_failed", error=str(e))
            raise


class DocumentParser:
    def __init__(self):
        self.parsers: list[Parser] = [
            MinerUOpenAPIParser(),  # mineru-open-api CLI：远程 API，支持多格式，表格/排版精度高
            MinerUParser(),         # MinerU SDK：本地推理
            MarkItDownParser(),
            UnstructuredParser(),
            PDFPlumberParser(),
            PyPDFParser(),
            ExcelParser(),
        ]
        self.fallback_order: dict[str, list[int]] = {
            # mineru-open-api → mineru SDK → markitdown → unstructured → pdfplumber → pypdf
            ".pdf": [0, 1, 2, 3, 4, 5],
            ".xlsx": [2, 6, 3],
            ".xls": [2, 6, 3],
            ".docx": [2, 3],
            ".doc": [2, 3],
        }

    def parse(self, content: bytes, filename: str = "", file_type: str = "") -> ParseResult:
        ext = file_type or os.path.splitext(filename)[1].lower()

        if ext not in self.fallback_order:
            raise ValueError(f"Unsupported file type: {ext}")

        last_error: Exception | None = None

        for parser_idx in self.fallback_order[ext]:
            parser = self.parsers[parser_idx]
            try:
                logger.info(
                    "trying_parser",
                    parser=type(parser).__name__,
                    filename=filename,
                )
                result = parser.parse(content, filename)
                logger.info(
                    "parser_succeeded",
                    parser=type(parser).__name__,
                    filename=filename,
                    pages=len(result.pages),
                    tables=len(result.tables),
                )
                return result
            except Exception as e:
                logger.warning(
                    "parser_failed",
                    parser=type(parser).__name__,
                    filename=filename,
                    error=str(e),
                )
                last_error = e

        raise last_error or RuntimeError(f"All parsers failed for {filename}")
