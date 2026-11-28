from enum import StrEnum

class TranscriptionServerTestModelStatus(StrEnum):
    LISTED = "listed"
    NONE = "none"
    NOT_LISTED = "not_listed"
    UNLISTED_SERVER = "unlisted_server"

    def __str__(self) -> str:
        return str(self.value)
