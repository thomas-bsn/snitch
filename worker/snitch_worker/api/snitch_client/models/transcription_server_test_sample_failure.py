from enum import StrEnum

class TranscriptionServerTestSampleFailure(StrEnum):
    ADDRESS_REFUSED = "address_refused"
    CONNECTION = "connection"
    HTTP_STATUS = "http_status"
    INVALID_RESPONSE = "invalid_response"
    TIMEOUT = "timeout"
    UNAUTHORIZED = "unauthorized"
    VALUE_0 = ""

    def __str__(self) -> str:
        return str(self.value)
