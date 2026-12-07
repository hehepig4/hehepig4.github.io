---
title: "Saturn: Agentic Natural Language-Driven Tabular Data Discovery"
collection: publications
permalink: /publication/2027-VLDB-Saturn
excerpt: 'Saturn uses a multi-agent framework to construct a user preference-based ontology and reusable table profiles for training-free, natural-language-driven tabular data discovery.'
# The issue is dated to the month.
date: 2026-11-01
venue: 'Proceedings of the VLDB Endowment (PVLDB)'
publication_status: published
accepted: 'October 2026'
paperurl: 'https://www.vldb.org/pvldb/vol20/p811-li.pdf'
pdfurl: 'https://www.vldb.org/pvldb/vol20/p811-li.pdf'
proceedingsurl: 'https://www.vldb.org/pvldb/volumes/20/#issue-3'
# The publisher lists this DOI. Enable the DOI button once it resolves.
assigned_doi: '10.14778/3860016.3860042'
codeurl: 'https://github.com/hehepig4/saturn'
ccf_rank: A
ccf_venue: VLDB conference
cv_reference: "PVLDB 2026 · 20(3), pp. 811–825 · VLDB 2027"
short_venue: "PVLDB · VLDB 2027"
issue_line: "20(3), 811–825 · Nov 2026"
byline: "**Zuohan Wu**, Jiachuan Wang, Jiake Ge, Xujia Li<sup>&#42;</sup>, Libin Zheng, Yongqi Zhang, Shuangyin Li, Lei Chen"
author_note: "<sup>&#42;</sup>Corresponding author."
citation: 'Zuohan Wu, Jiachuan Wang, Jiake Ge, Xujia Li, Libin Zheng, Yongqi Zhang, Shuangyin Li, Lei Chen. &quot;Saturn: Agentic Natural Language-Driven Tabular Data Discovery.&quot; <i>Proceedings of the VLDB Endowment</i>, vol. 20, no. 3, pp. 811–825, November 2026 (VLDB 2027). DOI: 10.14778/3860016.3860042.'
---

## Overview

Saturn is an expert-inspired, training-free pipeline for natural-language-driven tabular data discovery. A multi-agent framework constructs a User Preference-based Ontology (UPO) from query requirements and table evidence. Saturn reuses the ontology's concept-specific procedures to create compact table profiles and aligns queries to the same profile space for retrieval, without task-specific alignment training.

## Publication Details

- **Publication**: [Proceedings of the VLDB Endowment, vol. 20, no. 3]({{ page.proceedingsurl }}), pp. 811–825
- **Published**: {{ page.date | date: "%B %Y" }}
- **Conference**: VLDB 2027
- **Accepted**: {{ page.accepted }}
- **Paper**: [Official PVLDB PDF]({{ page.pdfurl }}) · [Camera-ready PDF](/files/2026-PVLDB-Saturn.pdf)
- **DOI**: {{ page.assigned_doi }}
- **Code**: [GitHub](https://github.com/hehepig4/saturn)

## BibTeX

{% raw %}
```bibtex
@article{wu2026saturn,
  author  = {Zuohan Wu and Jiachuan Wang and Jiake Ge and Xujia Li and
             Libin Zheng and Yongqi Zhang and Shuangyin Li and Lei Chen},
  title   = {Saturn: Agentic Natural Language-Driven Tabular Data Discovery},
  journal = {Proceedings of the VLDB Endowment},
  volume  = {20},
  number  = {3},
  pages   = {811--825},
  month   = nov,
  year    = {2026},
  doi     = {10.14778/3860016.3860042},
  url     = {https://www.vldb.org/pvldb/vol20/p811-li.pdf}
}
```
{% endraw %}
