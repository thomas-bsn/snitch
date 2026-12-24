from __future__ import annotations

from collections.abc import Mapping
from typing import Any, TypeVar, BinaryIO, TextIO, TYPE_CHECKING, Generator

from attrs import define as _attrs_define
from attrs import field as _attrs_field

from ..types import UNSET, Unset







T = TypeVar("T", bound="SearchHistoryItem")



@_attrs_define
class SearchHistoryItem:
    """
        Attributes:
            id (int):
            query (str):
     """

    id: int
    query: str





    def to_dict(self) -> dict[str, Any]:
        id = self.id

        query = self.query


        field_dict: dict[str, Any] = {}

        field_dict.update({
            "id": id,
            "query": query,
        })

        return field_dict



    @classmethod
    def from_dict(cls: type[T], src_dict: Mapping[str, Any]) -> T:
        d = dict(src_dict)
        id = d.pop("id")

        query = d.pop("query")

        search_history_item = cls(
            id=id,
            query=query,
        )

        return search_history_item
