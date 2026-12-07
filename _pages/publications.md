---
layout: academic
title: Publications
permalink: /publications/
profile_links: true
---

<div class="catalogue">
  <span id="selected-publications" aria-hidden="true"></span>
  <span id="full-publication-list" aria-hidden="true"></span>
  {% assign papers = site.publications | sort: 'date' | reverse %}
  {% assign forthcoming = papers | where: 'publication_status', 'accepted' %}
  {% if forthcoming.size > 0 %}
    <h2 id="forthcoming" class="group-heading">Forthcoming</h2>
    {% for paper in forthcoming %}{% include paper-row.html paper=paper %}{% endfor %}
  {% endif %}
  {% assign previous_year = '' %}
  {% for paper in papers %}
    {% unless paper.publication_status == 'accepted' %}
      {% assign year = paper.date | date: '%Y' %}
      {% if year != previous_year %}<span id="{{ year }}" aria-hidden="true"></span><h2 id="year-{{ year }}" class="group-heading">{{ year }}</h2>{% assign previous_year = year %}{% endif %}
      {% include paper-row.html paper=paper %}
    {% endunless %}
  {% endfor %}
  <h2 id="patents" class="group-heading">Patents</h2>
  <article class="paper-row patent">
    <p class="paper-meta"><span class="venue-tag">Chinese patent</span><span>CN115952789A · 2023</span></p>
    <h3><a href="https://patents.google.com/patent/CN115952789A/en">A Chinese Essay Review Method and Framework Based on Collocation Rhetoric Grammar Correction</a></h3>
    <div class="byline"><p>Guosheng Liang, Kaixuan Jiang, <strong>Zuohan Wu</strong>, Dongling Li, Guangya Liu, Jianxing Yu, Jian Yin</p></div>
  </article>
  <h2 id="research-topics" class="group-heading">Research topics</h2>
  <ul class="topic-list">
    <li><strong>Language models for data engineering.</strong> Log analysis and anomaly detection.</li>
    <li><strong>Deep reinforcement learning.</strong> Dynamic pricing, traffic signal control, and competitive optimization.</li>
    <li><strong>Graph-based retrieval-augmented generation.</strong> Dynamic graph structures for knowledge retrieval and generation.</li>
    <li><strong>Large reasoning models.</strong> How models reason, reflect, and correct themselves.</li>
  </ul>
</div>
