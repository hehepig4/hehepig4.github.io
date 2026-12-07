<section class="cv-section cv-education" markdown="1">

## Education
* **PhD candidate in Data Science and Analytics**, The Hong Kong University of Science and Technology (Guangzhou), 2024–present
  * Information Hub, Thrust of Data Science and Analytics
  * Advisor: Prof. Lei Chen (IEEE Fellow, ACM Fellow)
  * Co-advisor: Prof. Yongqi Zhang
  * Research Focus: Large Language Models, Data Mining, Deep Learning for Data Engineering

* **B.Eng. in Artificial Intelligence**, Sun Yat-sen University, 2020–2024
  * School of Artificial Intelligence
  * GPA: 3.9/4.0, Rank: 7/71 (Top 10%)
  * Thesis: Awarded University-level Excellent Thesis (Advisor: Prof. Libin Zheng)

</section>

<section class="cv-section cv-works" markdown="1">

## Publications

{% include cv-publications.html %}

</section>

<section class="cv-section cv-internship" markdown="1">

<span id="research-experience" aria-hidden="true"></span>

## Internship

**Research Intern**, Central Research Institute, CVTE (Vision Technology Co., Ltd.)<br>
*2023–2024*
* Led the algorithmic development of Optical Chemical Structure Recognition (OCSR), a challenging computer vision task
* Proposed a triple-alignment approach connecting image features, graph representations, and SMILES strings
* Developed an end-to-end pipeline for molecular structure recognition from images

</section>

<section class="cv-section cv-teaching" markdown="1">

## Teaching

{% include teaching-cv.html %}

</section>

<section class="cv-section cv-awards" markdown="1">

<span id="awards--honors" aria-hidden="true"></span>

## Awards & Honors
{: #awards-honors}

<ul>{% for award in site.data.academic_activities.awards %}
  <li><strong>{{ award.en.title | escape }}</strong>, {{ award.en.event | escape }}, {{ award.en.date | escape }}{% if award.en.note %}
    <ul><li>{{ award.en.note | escape }}</li></ul>{% endif %}</li>
{% endfor %}</ul>

</section>

<section class="cv-section cv-service" markdown="1">

## Academic Service
{% include academic-service.html %}

</section>

<p class="vita-updated"><em>Last updated: December 2026</em></p>
