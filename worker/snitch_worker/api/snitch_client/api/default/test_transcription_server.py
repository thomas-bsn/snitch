from http import HTTPStatus
from typing import Any, cast
from urllib.parse import quote

import httpx

from ...client import AuthenticatedClient, Client
from ...types import Response, UNSET
from ... import errors

from ...models.transcription_server_test import TranscriptionServerTest
from ...models.transcription_server_test_input import TranscriptionServerTestInput
from typing import cast



def _get_kwargs(
    *,
    body: TranscriptionServerTestInput,
    origin: str,
    x_csrf_token: str,

) -> dict[str, Any]:
    headers: dict[str, Any] = {}
    headers["Origin"] = origin

    headers["X-CSRF-Token"] = x_csrf_token







    _kwargs: dict[str, Any] = {
        "method": "post",
        "url": "/api/admin/transcription-settings/test",
    }

    _kwargs["json"] = body.to_dict()

    headers["Content-Type"] = "application/json"

    _kwargs["headers"] = headers
    return _kwargs



def _parse_response(*, client: AuthenticatedClient | Client, response: httpx.Response) -> Any | TranscriptionServerTest | None:
    if response.status_code == 200:
        response_200 = TranscriptionServerTest.from_dict(response.json())



        return response_200

    if response.status_code == 400:
        response_400 = cast(Any, None)
        return response_400

    if client.raise_on_unexpected_status:
        raise errors.UnexpectedStatus(response.status_code, response.content)
    else:
        return None


def _build_response(*, client: AuthenticatedClient | Client, response: httpx.Response) -> Response[Any | TranscriptionServerTest]:
    return Response(
        status_code=HTTPStatus(response.status_code),
        content=response.content,
        headers=response.headers,
        parsed=_parse_response(client=client, response=response),
    )


def sync_detailed(
    *,
    client: AuthenticatedClient,
    body: TranscriptionServerTestInput,
    origin: str,
    x_csrf_token: str,

) -> Response[Any | TranscriptionServerTest]:
    """  Administrateurs uniquement. Snitch teste lui-même l’adresse : GET /v1/models puis, pour un modèle
    listé (ou si le serveur ne liste rien), POST /v1/audio/transcriptions avec une seconde de silence
    synthétique. Aucune redirection suivie, aucun proxy ; adresses du réseau local et loopback admises,
    link-local, multicast et non spécifiées refusées. Ne renvoie jamais de corps de réponse ni de clé.

    Args:
        origin (str):
        x_csrf_token (str):
        body (TranscriptionServerTestInput):

    Raises:
        errors.UnexpectedStatus: If the server returns an undocumented status code and Client.raise_on_unexpected_status is True.
        httpx.TimeoutException: If the request takes longer than Client.timeout.

    Returns:
        Response[Any | TranscriptionServerTest]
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
    client: AuthenticatedClient,
    body: TranscriptionServerTestInput,
    origin: str,
    x_csrf_token: str,

) -> Any | TranscriptionServerTest | None:
    """  Administrateurs uniquement. Snitch teste lui-même l’adresse : GET /v1/models puis, pour un modèle
    listé (ou si le serveur ne liste rien), POST /v1/audio/transcriptions avec une seconde de silence
    synthétique. Aucune redirection suivie, aucun proxy ; adresses du réseau local et loopback admises,
    link-local, multicast et non spécifiées refusées. Ne renvoie jamais de corps de réponse ni de clé.

    Args:
        origin (str):
        x_csrf_token (str):
        body (TranscriptionServerTestInput):

    Raises:
        errors.UnexpectedStatus: If the server returns an undocumented status code and Client.raise_on_unexpected_status is True.
        httpx.TimeoutException: If the request takes longer than Client.timeout.

    Returns:
        Any | TranscriptionServerTest
     """


    return sync_detailed(
        client=client,
body=body,
origin=origin,
x_csrf_token=x_csrf_token,

    ).parsed

async def asyncio_detailed(
    *,
    client: AuthenticatedClient,
    body: TranscriptionServerTestInput,
    origin: str,
    x_csrf_token: str,

) -> Response[Any | TranscriptionServerTest]:
    """  Administrateurs uniquement. Snitch teste lui-même l’adresse : GET /v1/models puis, pour un modèle
    listé (ou si le serveur ne liste rien), POST /v1/audio/transcriptions avec une seconde de silence
    synthétique. Aucune redirection suivie, aucun proxy ; adresses du réseau local et loopback admises,
    link-local, multicast et non spécifiées refusées. Ne renvoie jamais de corps de réponse ni de clé.

    Args:
        origin (str):
        x_csrf_token (str):
        body (TranscriptionServerTestInput):

    Raises:
        errors.UnexpectedStatus: If the server returns an undocumented status code and Client.raise_on_unexpected_status is True.
        httpx.TimeoutException: If the request takes longer than Client.timeout.

    Returns:
        Response[Any | TranscriptionServerTest]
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
    client: AuthenticatedClient,
    body: TranscriptionServerTestInput,
    origin: str,
    x_csrf_token: str,

) -> Any | TranscriptionServerTest | None:
    """  Administrateurs uniquement. Snitch teste lui-même l’adresse : GET /v1/models puis, pour un modèle
    listé (ou si le serveur ne liste rien), POST /v1/audio/transcriptions avec une seconde de silence
    synthétique. Aucune redirection suivie, aucun proxy ; adresses du réseau local et loopback admises,
    link-local, multicast et non spécifiées refusées. Ne renvoie jamais de corps de réponse ni de clé.

    Args:
        origin (str):
        x_csrf_token (str):
        body (TranscriptionServerTestInput):

    Raises:
        errors.UnexpectedStatus: If the server returns an undocumented status code and Client.raise_on_unexpected_status is True.
        httpx.TimeoutException: If the request takes longer than Client.timeout.

    Returns:
        Any | TranscriptionServerTest
     """


    return (await asyncio_detailed(
        client=client,
body=body,
origin=origin,
x_csrf_token=x_csrf_token,

    )).parsed
