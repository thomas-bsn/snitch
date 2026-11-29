from __future__ import annotations

from collections.abc import Mapping
from typing import Any, TypeVar, BinaryIO, TextIO, TYPE_CHECKING, Generator

from attrs import define as _attrs_define
from attrs import field as _attrs_field

from ..types import UNSET, Unset

from ..models.get_worker_transcription_config_response_200_mode import GetWorkerTranscriptionConfigResponse200Mode






T = TypeVar("T", bound="GetWorkerTranscriptionConfigResponse200")



@_attrs_define
class GetWorkerTranscriptionConfigResponse200:
    """
        Attributes:
            mode (GetWorkerTranscriptionConfigResponse200Mode):
            endpoint (str):
            model (str):
            language (str):
            version (str):
            test_requested (bool):
            endpoint_override (str):
            api_key (str): Clé bearer centrale du serveur de transcription, vide s’il n’y en a pas, si la transcription
                n’est pas activée ou si ce Worker a sa propre adresse. Le Worker la préfère à TRANSCRIPTION_API_KEY et ne la
                journalise jamais.
     """

    mode: GetWorkerTranscriptionConfigResponse200Mode
    endpoint: str
    model: str
    language: str
    version: str
    test_requested: bool
    endpoint_override: str
    api_key: str





    def to_dict(self) -> dict[str, Any]:
        mode = self.mode.value

        endpoint = self.endpoint

        model = self.model

        language = self.language

        version = self.version

        test_requested = self.test_requested

        endpoint_override = self.endpoint_override

        api_key = self.api_key


        field_dict: dict[str, Any] = {}

        field_dict.update({
            "mode": mode,
            "endpoint": endpoint,
            "model": model,
            "language": language,
            "version": version,
            "test_requested": test_requested,
            "endpoint_override": endpoint_override,
            "api_key": api_key,
        })

        return field_dict



    @classmethod
    def from_dict(cls: type[T], src_dict: Mapping[str, Any]) -> T:
        d = dict(src_dict)
        mode = GetWorkerTranscriptionConfigResponse200Mode(d.pop("mode"))




        endpoint = d.pop("endpoint")

        model = d.pop("model")

        language = d.pop("language")

        version = d.pop("version")

        test_requested = d.pop("test_requested")

        endpoint_override = d.pop("endpoint_override")

        api_key = d.pop("api_key")

        get_worker_transcription_config_response_200 = cls(
            mode=mode,
            endpoint=endpoint,
            model=model,
            language=language,
            version=version,
            test_requested=test_requested,
            endpoint_override=endpoint_override,
            api_key=api_key,
        )

        return get_worker_transcription_config_response_200
