# Security Maturity Assessment – Enterprise UX & UI Case Study

> The Security Maturity Assessment platform is an enterprise web app to assess, score and approve the security maturity of 100+ government departments, replacing email chains and Excel files. Mohammad Azad was UX/UI design lead on this company project: research, information architecture, the approval workflow, the design system and 49 screens, Arabic first with English second.

- Web page: https://mohammadazad.com/portfolio/security-assessment-management/
- Type: case study of a company project (enterprise web app, MVP phase 1)
- Role: UX/UI design lead
- Designed in: Figma
- Users: about 115, in 8 roles

| Key fact | Value |
| --- | --- |
| User roles | 8: four on the security team, three in each department, one viewer |
| Workflow steps | 9, between the security team and the department |
| Screens | 49 |
| Security domains | 4: IT, OT, Fraud & Corruption, Physical |
| Controls per assessment | 50 to 60, each scored 0 to 5 with a weight |
| Languages | Arabic (right to left, by default) and English |

## 01 – The shift: from email chains to one source of truth

| Before · Email & Excel | After · One platform |
| --- | --- |
| Files lost in email chains | One source of truth |
| Scores worked out by hand | One scoring engine, used everywhere |
| No one knew who was late | A deadline on every step |
| Whole reports sent back | Only flagged items reopen |

## 02 – My role

- **Research:** stakeholders, personas and the platform's structure.
- **UX:** the 9-step workflow and the 6-step campaign wizard.
- **UI design:** the design system and 49 screens in Figma.

## 03 – Four domains, one score

A score rolls up from each control to its function, domain, department and the whole organisation. IT Security, OT Security, Fraud & Corruption and Physical Security each have their own team and toolkit; Fraud & Corruption allows no "not applicable" answers.

## 04 – The workflow: nine steps, two sides

1. **Prepare** (auditor): builds the framework, sets up the campaign and publishes it.
2. **Answer** (department SPOC): answers the self-assessment, attaches evidence and submits one function at a time.
3. **Validate** (auditor): checks the evidence and scores each control 0 to 5, or sends flagged controls back to the SPOC.
4. **Report** (auditor): scores lock and the platform drafts the report.
5. **Review** (team leader): approves, or asks for modifications on flagged items.
6. **Approve** (SMD director): the final approval on the security side, or modifications on flagged items.
7. **Acknowledge** (department director): accepts the findings or returns items with comments.
8. **Sign off** (CEO): signs off the whole assessment for the organisation.
9. **Publish** (platform): dashboards update, reports go out and the campaign is archived.

Two rules hold throughout: every return is partial (only flagged items unlock; everything else stays frozen), and approvers never reach the SPOC directly (returns go through the auditor).

## 05 – The screens: 20 key screens in 6 stages

- **Frameworks:** framework library, framework detail, version comparison (added, removed, modified and reweighted controls, row by row).
- **Set up:** a 6-step campaign wizard (framework, targeting, scope per department, schedule and SLA, assignment, review and publish), saved as a draft as you go.
- **Campaigns:** campaign list, campaign detail with each department's step and progress, SLA tracking against every deadline.
- **Answer:** the SPOC's self-assessment by function; a control's answer with its 0 to 5 score, evidence and thread; evidence files linked to controls.
- **Validate:** the validation queue and the validation of a submission.
- **Score & report:** scoring from each control up to the campaign; a reports centre with four templates, generated in the background through a 3-step wizard.

## 06 – One platform, eight views

Each role opens on its own dashboard and sees only its own scope, by role, domain, department and status: Admin, Auditor, Team Leader and SMD Director on the security team; SPOC, Department Director and CEO in the department; and a read-only Viewer. A SPOC can follow statuses, but scores stay hidden until publication.

## 07 – Design challenge: one calculation, everywhere

An earlier attempt was rejected because different screens showed different numbers. So one scoring engine calculates every score as Σ(weight × score) / Σweight, at full precision, rounded once on screen, and every dashboard, approval and report reads that one result. The page has a live calculator: change a control's score and the gauge and the same score on three screens move together.

Returns are partial, not binary: an approver flags the items to fix, only those reopen, and the rest stay frozen, so nobody redoes forty items to fix three.

## Links

- Next case study, Mahavedh: https://mohammadazad.com/portfolio/social-media-for-farmers/
- Assets Management System: https://mohammadazad.com/portfolio/assets-management-system/
- Attendance Management System: https://mohammadazad.com/portfolio/attendance-management-system/
- Mohammad Azad, portfolio: https://mohammadazad.com/
- LinkedIn: https://www.linkedin.com/in/mohammad-azad
- Dribbble: https://dribbble.com/mohammad-azad
- Contact: iazad@outlook.com
