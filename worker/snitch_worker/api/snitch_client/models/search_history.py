from __future__ import annotations

from collections.abc import Mapping
from typing import Any, TypeVar, BinaryIO, TextIO, TYPE_CHECKING, Generator

from attrs import define as _attrs_define
from attrs import field as _attrs_field

from ..types import UNSET, Unset

from typing import cast

if TYPE_CHECKING:
  from ..models.search_history_item import SearchHistoryItem





T = TypeVar("T", bound="SearchHistory")



@_attrs_define
class SearchHistory:
    """
        Attributes:
            items (list[SearchHistoryItem]):
     """

    items: list[SearchHistoryItem]





    def to_dict(self) -> dict[str, Any]:
        from ..models.search_history_item import SearchHistoryItem # noqa: PLC0415
        items = []
        for items_item_data in self.items:
            items_item = items_item_data.to_dict()
            items.append(items_item)




        field_dict: dict[str, Any] = {}

        field_dict.update({
            "items": items,
        })

        return field_dict



    @classmethod
    def from_dict(cls: type[T], src_dict: Mapping[str, Any]) -> T:
        from ..models.search_history_item import SearchHistoryItem # noqa: PLC0415
        d = dict(src_dict)
        items = []
        _items = d.pop("items")
        for items_item_data in (_items):
            items_item = SearchHistoryItem.from_dict(items_item_data)



            items.append(items_item)


        search_history = cls(
            items=items,
        )

        return search_history
