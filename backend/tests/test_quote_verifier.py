from app.core.quote_verifier import verify_quote


def test_exact_quote_match_returns_exact_offsets():
    msg = "Please build a modern website quickly for our bakery."
    result = verify_quote(msg, "modern website")

    assert result.verified is True
    assert result.span is not None
    assert result.span.matched_text == "modern website"
    assert msg[result.span.start : result.span.end] == "modern website"


def test_case_and_whitespace_normalized_match_maps_back_to_original():
    msg = "We want a   MODERN\nwebsite   with contact form."
    result = verify_quote(msg, "  modern   website ")

    assert result.verified is True
    assert result.span is not None
    assert result.span.matched_text == "MODERN\nwebsite"
    assert msg[result.span.start : result.span.end] == "MODERN\nwebsite"


def test_fabricated_quote_is_flagged_unverified():
    msg = "Build a modern website quickly."
    result = verify_quote(msg, "e-commerce checkout with Stripe")

    assert result.verified is False
    assert result.span is None


def test_partial_hallucinated_quote_is_flagged_unverified():
    msg = "Build a modern website quickly."
    result = verify_quote(msg, "modern website by Friday")

    assert result.verified is False
    assert result.span is None


def test_empty_quote_is_unverified():
    result = verify_quote("Build a website.", "   ")

    assert result.verified is False
    assert result.span is None
