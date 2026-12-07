---
layout: room-link
title: Sitemap
permalink: /sitemap/
---
- [Home]({{ '/' | relative_url }}) · [中文主页]({{ '/zh/' | relative_url }})
- [Publications]({{ '/publications/' | relative_url }})
- [Experience]({{ '/teaching/' | relative_url }})
- [CV]({{ '/cv/' | relative_url }})
- [XML sitemap]({{ '/sitemap.xml' | relative_url }})

## Publications

{% assign publications = site.publications | sort: 'date' | reverse %}{% for paper in publications %}
- [{{ paper.title | escape }}]({{ paper.url | relative_url }}){% endfor %}

## Courses

{% assign courses = site.teaching | sort: 'date' | reverse %}{% for course in courses %}
- [{{ course.title | escape }}]({{ course.url | relative_url }}){% endfor %}
