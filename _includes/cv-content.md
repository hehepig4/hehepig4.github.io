{% assign activities = site.data.academic_activities %}
<section class="cv-section cv-education">
  <h2 id="education">Education</h2>
  <div class="cv-row">
    <span class="cv-label">2024–present</span>
    <div>
      <strong>The Hong Kong University of Science and Technology (Guangzhou)</strong>
      <p>Data Science and Analytics · Advised by <span>Lei Chen</span> and <span>Yongqi Zhang</span></p>
    </div>
  </div>
  <div class="cv-row">
    <span class="cv-label">2020–2024</span>
    <div>
      <strong>Sun Yat-sen University</strong>
      <p>B.Eng. in Artificial Intelligence · Excellent Thesis Award</p>
    </div>
  </div>
</section>

<section class="cv-section cv-works">
  <h2 id="publications">Publications</h2>
  {% include cv-publications.html %}
</section>

<section class="cv-section cv-internship">
  <span id="research-experience" aria-hidden="true"></span>
  <h2 id="internship">Internship</h2>
  <div class="cv-row">
    <span class="cv-label">{{ activities.internship.period }}</span>
    <div>
      <strong>{{ activities.internship.en.title }}, {{ activities.internship.employer }} Central Research Institute</strong>
      <p>Developed an optical chemical structure recognition system that aligns image features, molecular graphs, and SMILES strings.</p>
    </div>
  </div>
</section>

<section class="cv-section cv-teaching">
  <h2 id="teaching">Teaching <small>Weekly labs at HKUST (Guangzhou)</small></h2>
  {% include teaching-cv.html %}
</section>

<section class="cv-section cv-awards">
  <span id="awards--honors" aria-hidden="true"></span>
  <h2 id="awards-honors">Awards</h2>
  {% for award in activities.awards %}
    <div class="cv-row"><span class="cv-label">{{ award.en.cv_date | default: award.en.date | escape }}</span>
      <div><strong>{{ award.en.title | escape }}</strong>, {{ award.en.event | escape }}</div>
    </div>
  {% endfor %}
</section>

<section class="cv-section cv-service">
  <h2 id="academic-service">Academic Service</h2>
  {% for group in activities.service %}
    {% if group.key == 'reviewing' %}
      <div class="cv-row"><span class="cv-label">Reviewer</span>
        <div>{% for role in group.records %}{% if role.cv_label %}{{ role.cv_label | escape }}{% else %}{{ role.entries | join: ' · ' | escape }}{% endif %}{% unless forloop.last %} · {% endunless %}{% endfor %}</div>
      </div>
    {% else %}
      {% for role in group.records %}
        <div class="cv-row"><span class="cv-label">{{ role.kind | capitalize }}</span>
          <div>{% for meeting in role.entries %}<span class="cv-meeting">{{ meeting | escape }}</span>{% unless forloop.last %}&nbsp;· {% endunless %}{% endfor %}</div>
        </div>
      {% endfor %}
    {% endif %}
  {% endfor %}
</section>
