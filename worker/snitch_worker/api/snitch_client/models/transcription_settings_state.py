from __future__ import annotations

from collections.abc import Mapping
from typing import Any, TypeVar, BinaryIO, TextIO, TYPE_CHECKING, Generator

from attrs import define as _attrs_define
from attrs import field as _attrs_field

from ..types import UNSET, Unset

from ..models.transcription_settings_state_mode import TranscriptionSettingsStateMode
from ..models.transcription_settings_state_status import TranscriptionSettingsStateStatus






T = TypeVar("T", bound="TranscriptionSettingsState")



@_attrs_define
class TranscriptionSettingsState:
    """
        Attributes:
            mode (TranscriptionSettingsStateMode):
            status (TranscriptionSettingsStateStatus):
            endpoint (str):
            model (str):
            language (str):
            version (str):
            has_api_key (bool): Une clé du serveur de transcription est enregistrée (sa valeur n’est jamais renvoyée).
     """

    mode: TranscriptionSettingsStateMode
    status: TranscriptionSettingsStateStatus
    endpoint: str
    model: str
    language: str
    version: str
    has_api_key: bool
    additional_properties: dict[str, Any] = _attrs_field(init=False, factory=dict)





    def to_dict(self) -> dict[str, Any]:
        mode = self.mode.value

        status = self.status.value

        endpoint = self.endpoint

        model = self.model

        language = self.language

        version = self.version

        has_api_key = self.has_api_key


        field_dict: dict[str, Any] = {}
        field_dict.update(self.additional_properties)
        field_dict.update({
            "mode": mode,
            "status": status,
            "endpoint": endpoint,
            "model": model,
            "language": language,
            "version": version,
            "has_api_key": has_api_key,
        })

        return field_dict



    @classmethod
    def from_dict(cls: type[T], src_dict: Mapping[str, Any]) -> T:
        d = dict(src_dict)
        mode = TranscriptionSettingsStateMode(d.pop("mode"))




        status = TranscriptionSettingsStateStatus(d.pop("status"))




        endpoint = d.pop("endpoint")

        model = d.pop("model")

        language = d.pop("language")

        version = d.pop("version")

        has_api_key = d.pop("has_api_key")

        transcription_settings_state = cls(
            mode=mode,
            status=status,
            endpoint=endpoint,
            model=model,
            language=language,
            version=version,
            has_api_key=has_api_key,
        )


        transcription_settings_state.additional_properties = d
        return transcription_settings_state

    @property
    def additional_keys(self) -> list[str]:
        return list(self.additional_properties.keys())

    def __getitem__(self, key: str) -> Any:
        return self.additional_properties[key]

    def __setitem__(self, key: str, value: Any) -> None:
        self.additional_properties[key] = value

    def __delitem__(self, key: str) -> None:
        del self.additional_properties[key]

    def __contains__(self, key: str) -> bool:
        return key in self.additional_properties
