---
layout: room-link
room_route: papers
title: Publications
permalink: /publications/
---
<ul>
{% assign papers = site.publications | sort: 'date' | reverse %}
{% for paper in papers %}
  <li><a href="{{ paper.url | relative_url }}">{{ paper.title | escape }}</a> · {{ paper.short_venue | escape }}</li>
{% endfor %}
{% for item in site.data.workbench %}{% if item.category == 'patent' %}<li><a href="{{ item.url }}">{{ item.title | escape }}</a> · {{ item.venue | escape }}</li>{% endif %}{% endfor %}
</ul>
