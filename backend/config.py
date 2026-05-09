from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    anthropic_api_key: str
    max_file_size_mb: int = 20
    max_files_per_session: int = 10
    max_requests_per_hour: int = 20
    cors_origins: list[str] = ["http://localhost:5173", "http://localhost:3000"]

    class Config:
        env_file = ".env"


@lru_cache
def get_settings() -> Settings:
    return Settings()


ALLOWED_EXTENSIONS = {
    "image": {".png", ".jpg", ".jpeg", ".gif", ".webp"},
    "pdf": {".pdf"},
    "document": {".docx"},
    "text": {".txt", ".log", ".csv", ".yaml", ".yml", ".json", ".xml", ".md"},
}

ALL_ALLOWED_EXTENSIONS = {
    ext for exts in ALLOWED_EXTENSIONS.values() for ext in exts
}

FRAMEWORKS = [
    "SAMA CSF", "NCA-ECC", "ISO 27001", "PCI-DSS", "NIST CSF",
    "COBIT 2019", "PDPL", "Custom",
]

AUDIT_AREAS = [
    "Access Management", "Change Management", "Incident Management",
    "Business Continuity", "Data Protection", "Cloud Security",
    "Network Security", "Vendor Management", "Physical Security", "Custom",
]

KSA_FRAMEWORKS = {"SAMA CSF", "NCA-ECC", "PDPL"}
