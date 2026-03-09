def add_utility_cards(cards: list[str]) -> list[str]:
    utility = ["?", "∞", "☕"]
    for card in utility:
        if card not in cards:
            cards.append(card)
    return cards
