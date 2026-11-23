"""Security tests for RSS XML parsing (SEC-KN-03)."""

from __future__ import annotations

import pytest
from defusedxml.common import DefusedXmlException, EntitiesForbidden

from app.services.ingestion.rss import parse_rss_feed

BILLION_LAUGHS_RSS = """<?xml version="1.0"?>
<!DOCTYPE lolz [
 <!ENTITY lol "lol">
 <!ELEMENT lolz (#PCDATA)>
 <!ENTITY lol1 "&lol;&lol;&lol;&lol;&lol;&lol;&lol;&lol;&lol;&lol;">
 <!ENTITY lol2 "&lol1;&lol1;&lol1;&lol1;&lol1;&lol1;&lol1;&lol1;&lol1;&lol1;">
 <!ENTITY lol3 "&lol2;&lol2;&lol2;&lol2;&lol2;&lol2;&lol2;&lol2;&lol2;&lol2;">
 <!ENTITY lol4 "&lol3;&lol3;&lol3;&lol3;&lol3;&lol3;&lol3;&lol3;&lol3;&lol3;">
 <!ENTITY lol5 "&lol4;&lol4;&lol4;&lol4;&lol4;&lol4;&lol4;&lol4;&lol4;&lol4;">
]>
<rss version="2.0">
  <channel>
    <title>&lol5;</title>
    <item>
      <title>Exploit</title>
      <link>https://example.com/exploit</link>
      <description>&lol5;</description>
    </item>
  </channel>
</rss>
"""


def test_billion_laughs_entity_expansion_is_refused():
    """SEC-KN-03: entity expansion / billion laughs XML must be rejected."""
    with pytest.raises((EntitiesForbidden, DefusedXmlException)):
        parse_rss_feed(BILLION_LAUGHS_RSS, "https://example.com/feed.xml")
