from enum import StrEnum

class SetupStepInputStep(StrEnum):
    DISCORD = "discord"
    HUGGINGFACE = "huggingface"
    IMPORT = "import"
    LOCATION = "location"
    SEMANTIC_SEARCH = "semantic_search"
    TRANSCRIPTION = "transcription"
    WORKER = "worker"

    def __str__(self) -> str:
        return str(self.value)
