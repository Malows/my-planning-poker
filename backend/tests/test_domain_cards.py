"""Tests for app.services.game_service"""

from app.domain.cards import add_utility_cards


class TestAddUtilityCards:
    def test_add_utility_cards(self):
        cards = ["1", "2", "3"]
        result = add_utility_cards(cards)
        assert "?" in result
        assert "∞" in result
        assert "☕" in result

    def test_custom_length(self):
        cards = ["1", "2", "3", "?", "∞"]
        result = add_utility_cards(cards)
        assert result.count("?") == 1
        assert result.count("∞") == 1
        assert result.count("☕") == 1
