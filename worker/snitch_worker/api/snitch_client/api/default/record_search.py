from http import HTTPStatus
from typing import Any, cast
from urllib.parse import quote

import httpx

from ...client import AuthenticatedClient, Client
from ...types import Response, UNSET
from ... import errors

from ...models.error import Error
from ...models.search_history import SearchHistory
from ...models.search_history_input import SearchHistoryInput
from typing import cast



def _get_kwargs(
    *,
    body: SearchHistoryInput,
    origin: str,
    x_csrf_token: str,

) -> dict[str, Any]:
    headers: dict[str, Any] = {}
    headers["Origin"] = origin

    headers["X-CSRF-Token"] = x_csrf_token







    _kwargs: dict[str, Any] = {
        "method": "post",
        "url": "/api/account/searches",
    }

    _kwargs["json"] = body.to_dict()

    headers["Content-Type"] = "application/json"

    _kwargs["headers"] = headers
    return _kwargs



def _parse_response(*, client: AuthenticatedClient | Client, response: httpx.Response) -> Error | SearchHistory:
    if response.status_code == 200:
        response_200 = SearchHistory.from_dict(response.json())



        return response_200

    response_default = Error.from_dict(response.json())



    return response_default



def _build_response(*, client: AuthenticatedClient | Client, response: httpx.Response) -> Response[Error | SearchHistory]:
    return Response(
        status_code=HTTPStatus(response.status_code),
        content=response.content,
        headers=response.headers,
        parsed=_parse_response(client=client, response=response),
    )


def sync_detailed(
    *,
    client: AuthenticatedClient | Client,
    body: SearchHistoryInput,
    origin: str,
    x_csrf_token: str,

) -> Response[Error | SearchHistory]:
    """  Ajoute une recherche soumise à l'historique du compte connecté, sans la lancer. Le texte est
    débarrassé de ses espaces de début et de fin ; un texte déjà présent, sans distinction de casse,
    remonte en tête en gardant son identifiant. Seules les cinq plus récentes sont conservées.

    Args:
        origin (str):
        x_csrf_token (str):
        body (SearchHistoryInput):

    Raises:
        errors.UnexpectedStatus: If the server returns an undocumented status code and Client.raise_on_unexpected_status is True.
        httpx.TimeoutException: If the request takes longer than Client.timeout.

    Returns:
        Response[Error | SearchHistory]
     """


    kwargs = _get_kwargs(
        body=body,
origin=origin,
x_csrf_token=x_csrf_token,

    )

    response = client.get_httpx_client().request(
        **kwargs,
    )

    return _build_response(client=client, response=response)

def sync(
    *,
    client: AuthenticatedClient | Client,
    body: SearchHistoryInput,
    origin: str,
    x_csrf_token: str,

) -> Error | SearchHistory | None:
    """  Ajoute une recherche soumise à l'historique du compte connecté, sans la lancer. Le texte est
    débarrassé de ses espaces de début et de fin ; un texte déjà présent, sans distinction de casse,
    remonte en tête en gardant son identifiant. Seules les cinq plus récentes sont conservées.

    Args:
        origin (str):
        x_csrf_token (str):
        body (SearchHistoryInput):

    Raises:
        errors.UnexpectedStatus: If the server returns an undocumented status code and Client.raise_on_unexpected_status is True.
        httpx.TimeoutException: If the request takes longer than Client.timeout.

    Returns:
        Error | SearchHistory
     """


    return sync_detailed(
        client=client,
body=body,
origin=origin,
x_csrf_token=x_csrf_token,

    ).parsed

async def asyncio_detailed(
    *,
    client: AuthenticatedClient | Client,
    body: SearchHistoryInput,
    origin: str,
    x_csrf_token: str,

) -> Response[Error | SearchHistory]:
    """  Ajoute une recherche soumise à l'historique du compte connecté, sans la lancer. Le texte est
    débarrassé de ses espaces de début et de fin ; un texte déjà présent, sans distinction de casse,
    remonte en tête en gardant son identifiant. Seules les cinq plus récentes sont conservées.

    Args:
        origin (str):
        x_csrf_token (str):
        body (SearchHistoryInput):

    Raises:
        errors.UnexpectedStatus: If the server returns an undocumented status code and Client.raise_on_unexpected_status is True.
        httpx.TimeoutException: If the request takes longer than Client.timeout.

    Returns:
        Response[Error | SearchHistory]
     """


    kwargs = _get_kwargs(
        body=body,
origin=origin,
x_csrf_token=x_csrf_token,

    )

    response = await client.get_async_httpx_client().request(
        **kwargs
    )

    return _build_response(client=client, response=response)

async def asyncio(
    *,
    client: AuthenticatedClient | Client,
    body: SearchHistoryInput,
    origin: str,
    x_csrf_token: str,

) -> Error | SearchHistory | None:
    """  Ajoute une recherche soumise à l'historique du compte connecté, sans la lancer. Le texte est
    débarrassé de ses espaces de début et de fin ; un texte déjà présent, sans distinction de casse,
    remonte en tête en gardant son identifiant. Seules les cinq plus récentes sont conservées.

    Args:
        origin (str):
        x_csrf_token (str):
        body (SearchHistoryInput):

    Raises:
        errors.UnexpectedStatus: If the server returns an undocumented status code and Client.raise_on_unexpected_status is True.
        httpx.TimeoutException: If the request takes longer than Client.timeout.

    Returns:
        Error | SearchHistory
     """


    return (await asyncio_detailed(
        client=client,
body=body,
origin=origin,
x_csrf_token=x_csrf_token,

    )).parsed
