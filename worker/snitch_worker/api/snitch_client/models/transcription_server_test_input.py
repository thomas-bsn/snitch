from __future__ import annotations

from collections.abc import Mapping
from typing import Any, TypeVar, BinaryIO, TextIO, TYPE_CHECKING, Generator

from attrs import define as _attrs_define
from attrs import field as _attrs_field

from ..types import UNSET, Unset

from ..types import UNSET, Unset






T = TypeVar("T", bound="TranscriptionServerTestInput")



@_attrs_define
class TranscriptionServerTestInput:
    """
        Attributes:
            endpoint (str):
            model (str | Unset): Modèle à essayer ; absent, seule la liste des modèles est lue.
            api_key (str | Unset): Clé à essayer. Absente : la clé enregistrée, seulement si endpoint est l’adresse
                enregistrée. Vide : aucune clé.
     """

    endpoint: str
    model: str | Unset = UNSET
    api_key: str | Unset = UNSET





    def to_dict(self) -> dict[str, Any]:
        endpoint = self.endpoint

        model = self.model

        api_key = self.api_key


        field_dict: dict[str, Any] = {}

        field_dict.update({
            "endpoint": endpoint,
        })
        if model is not UNSET:
            field_dict["model"] = model
        if api_key is not UNSET:
            field_dict["api_key"] = api_key

        return field_dict



    @classmethod
    def from_dict(cls: type[T], src_dict: Mapping[str, Any]) -> T:
        d = dict(src_dict)
        endpoint = d.pop("endpoint")

        model = d.pop("model", UNSET)

        api_key = d.pop("api_key", UNSET)

        transcription_server_test_input = cls(
            endpoint=endpoint,
            model=model,
            api_key=api_key,
        )

        return transcription_server_test_input
