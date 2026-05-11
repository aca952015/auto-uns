import io
import os
from dataclasses import dataclass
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
            UnstructuredParser(),
            PDFPlumberParser(),
            PyPDFParser(),
            ExcelParser(),
        ]
        self.fallback_order: dict[str, list[int]] = {
            ".pdf": [0, 1, 2],  # unstructured → pdfplumber → pypdf
            ".xlsx": [3, 0],
            ".xls": [3, 0],
            ".docx": [0],
            ".doc": [0],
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
