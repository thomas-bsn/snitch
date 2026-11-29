from __future__ import annotations

from collections.abc import Mapping
from typing import Any, TypeVar, BinaryIO, TextIO, TYPE_CHECKING, Generator

from attrs import define as _attrs_define
from attrs import field as _attrs_field

from ..types import UNSET, Unset

from ..models.transcription_server_test_failure import TranscriptionServerTestFailure
from ..models.transcription_server_test_model_status import TranscriptionServerTestModelStatus
from ..models.transcription_server_test_sample import TranscriptionServerTestSample
from ..models.transcription_server_test_sample_failure import TranscriptionServerTestSampleFailure
from typing import cast






T = TypeVar("T", bound="TranscriptionServerTest")



@_attrs_define
class TranscriptionServerTest:
    """
        Attributes:
            reachable (bool): Le serveur a répondu en HTTP à GET /v1/models.
            latency_ms (int):
            failure (TranscriptionServerTestFailure):
            status_code (int):
            models_listed (bool): Le serveur expose une liste de modèles (facultative dans l’API).
            models (list[str]):
            model_status (TranscriptionServerTestModelStatus): none : aucun modèle demandé ; unlisted_server : le serveur ne
                liste pas ses modèles, l’échantillon tranche.
            sample (TranscriptionServerTestSample): Transcription d’une seconde de silence synthétique par le modèle choisi.
                Jamais tentée pour un modèle absent de la liste du serveur.
            sample_failure (TranscriptionServerTestSampleFailure):
            sample_status_code (int):
            sample_latency_ms (int):
     """

    reachable: bool
    latency_ms: int
    failure: TranscriptionServerTestFailure
    status_code: int
    models_listed: bool
    models: list[str]
    model_status: TranscriptionServerTestModelStatus
    sample: TranscriptionServerTestSample
    sample_failure: TranscriptionServerTestSampleFailure
    sample_status_code: int
    sample_latency_ms: int





    def to_dict(self) -> dict[str, Any]:
        reachable = self.reachable

        latency_ms = self.latency_ms

        failure = self.failure.value

        status_code = self.status_code

        models_listed = self.models_listed

        models = self.models



        model_status = self.model_status.value

        sample = self.sample.value

        sample_failure = self.sample_failure.value

        sample_status_code = self.sample_status_code

        sample_latency_ms = self.sample_latency_ms


        field_dict: dict[str, Any] = {}

        field_dict.update({
            "reachable": reachable,
            "latency_ms": latency_ms,
            "failure": failure,
            "status_code": status_code,
            "models_listed": models_listed,
            "models": models,
            "model_status": model_status,
            "sample": sample,
            "sample_failure": sample_failure,
            "sample_status_code": sample_status_code,
            "sample_latency_ms": sample_latency_ms,
        })

        return field_dict



    @classmethod
    def from_dict(cls: type[T], src_dict: Mapping[str, Any]) -> T:
        d = dict(src_dict)
        reachable = d.pop("reachable")

        latency_ms = d.pop("latency_ms")

        failure = TranscriptionServerTestFailure(d.pop("failure"))




        status_code = d.pop("status_code")

        models_listed = d.pop("models_listed")

        models = cast(list[str], d.pop("models"))


        model_status = TranscriptionServerTestModelStatus(d.pop("model_status"))




        sample = TranscriptionServerTestSample(d.pop("sample"))




        sample_failure = TranscriptionServerTestSampleFailure(d.pop("sample_failure"))




        sample_status_code = d.pop("sample_status_code")

        sample_latency_ms = d.pop("sample_latency_ms")

        transcription_server_test = cls(
            reachable=reachable,
            latency_ms=latency_ms,
            failure=failure,
            status_code=status_code,
            models_listed=models_listed,
            models=models,
            model_status=model_status,
            sample=sample,
            sample_failure=sample_failure,
            sample_status_code=sample_status_code,
            sample_latency_ms=sample_latency_ms,
        )

        return transcription_server_test
