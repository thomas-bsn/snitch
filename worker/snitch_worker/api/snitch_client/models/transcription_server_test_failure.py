from enum import StrEnum

class TranscriptionServerTestFailure(StrEnum):
    ADDRESS_REFUSED = "address_refused"
    CONNECTION = "connection"
    TIMEOUT = "timeout"
    UNAUTHORIZED = "unauthorized"
    VALUE_0 = ""

    def __str__(self) -> str:
        return str(self.value)
