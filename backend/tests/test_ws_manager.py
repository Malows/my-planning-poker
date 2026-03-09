"""Tests for app.ws.manager.ConnectionManager"""

from unittest.mock import AsyncMock

import pytest

from app.ws.manager import ConnectionManager


@pytest.fixture()
def mgr():
    return ConnectionManager()


def _make_ws(accept=True) -> AsyncMock:
    ws = AsyncMock()
    ws.accept = AsyncMock()
    ws.send_json = AsyncMock()
    ws.close = AsyncMock()
    return ws


class TestConnect:
    @pytest.mark.asyncio
    async def test_connect_stores_websocket(self, mgr: ConnectionManager):
        ws = _make_ws()
        await mgr.connect("g1", "p1", ws)

        assert "p1" in mgr.active_connections["g1"]
        ws.accept.assert_awaited_once()

    @pytest.mark.asyncio
    async def test_connect_replaces_existing(self, mgr: ConnectionManager):
        ws1 = _make_ws()
        ws2 = _make_ws()

        await mgr.connect("g1", "p1", ws1)
        await mgr.connect("g1", "p1", ws2)

        assert mgr.active_connections["g1"]["p1"] is ws2
        ws1.close.assert_awaited_once()


class TestDisconnect:
    @pytest.mark.asyncio
    async def test_disconnect_removes_player(self, mgr: ConnectionManager):
        ws = _make_ws()
        await mgr.connect("g1", "p1", ws)
        mgr.disconnect("g1", "p1")

        assert "p1" not in mgr.active_connections.get("g1", {})

    @pytest.mark.asyncio
    async def test_disconnect_cleans_empty_game(self, mgr: ConnectionManager):
        ws = _make_ws()
        await mgr.connect("g1", "p1", ws)
        mgr.disconnect("g1", "p1")

        assert "g1" not in mgr.active_connections


class TestBroadcast:
    @pytest.mark.asyncio
    async def test_broadcast_to_all(self, mgr: ConnectionManager):
        ws1 = _make_ws()
        ws2 = _make_ws()
        await mgr.connect("g1", "p1", ws1)
        await mgr.connect("g1", "p2", ws2)

        msg = {"type": "test", "payload": {}}
        await mgr.broadcast_to_game("g1", msg)

        ws1.send_json.assert_awaited_once_with(msg)
        ws2.send_json.assert_awaited_once_with(msg)

    @pytest.mark.asyncio
    async def test_broadcast_excludes_player(self, mgr: ConnectionManager):
        ws1 = _make_ws()
        ws2 = _make_ws()
        await mgr.connect("g1", "p1", ws1)
        await mgr.connect("g1", "p2", ws2)

        msg = {"type": "test", "payload": {}}
        await mgr.broadcast_to_game("g1", msg, exclude_player="p1")

        ws1.send_json.assert_not_awaited()
        ws2.send_json.assert_awaited_once_with(msg)

    @pytest.mark.asyncio
    async def test_broadcast_disconnects_broken_ws(self, mgr: ConnectionManager):
        ws1 = _make_ws()
        ws1.send_json.side_effect = Exception("broken")
        await mgr.connect("g1", "p1", ws1)

        await mgr.broadcast_to_game("g1", {"type": "test"})

        # p1 should be disconnected
        assert "p1" not in mgr.active_connections.get("g1", {})

    @pytest.mark.asyncio
    async def test_broadcast_to_nonexistent_game(self, mgr: ConnectionManager):
        # Should not raise
        await mgr.broadcast_to_game("no-game", {"type": "test"})


class TestSendToPlayer:
    @pytest.mark.asyncio
    async def test_send_to_existing_player(self, mgr: ConnectionManager):
        ws = _make_ws()
        await mgr.connect("g1", "p1", ws)

        msg = {"type": "hello"}
        await mgr.send_to_player("g1", "p1", msg)
        ws.send_json.assert_awaited_once_with(msg)

    @pytest.mark.asyncio
    async def test_send_to_nonexistent_player(self, mgr: ConnectionManager):
        # Should not raise
        await mgr.send_to_player("g1", "ghost", {"type": "test"})

    @pytest.mark.asyncio
    async def test_send_disconnects_on_error(self, mgr: ConnectionManager):
        ws = _make_ws()
        ws.send_json.side_effect = Exception("broken")
        await mgr.connect("g1", "p1", ws)

        await mgr.send_to_player("g1", "p1", {"type": "test"})

        assert "p1" not in mgr.active_connections.get("g1", {})


class TestGetOnlinePlayerIds:
    @pytest.mark.asyncio
    async def test_returns_connected_ids(self, mgr: ConnectionManager):
        ws1 = _make_ws()
        ws2 = _make_ws()
        await mgr.connect("g1", "p1", ws1)
        await mgr.connect("g1", "p2", ws2)

        ids = mgr.get_online_player_ids("g1")
        assert ids == {"p1", "p2"}

    def test_empty_for_unknown_game(self, mgr: ConnectionManager):
        ids = mgr.get_online_player_ids("no-game")
        assert ids == set()
