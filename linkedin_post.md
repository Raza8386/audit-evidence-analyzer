# LinkedIn Post — Audit Evidence Analyzer

---

🚀 Excited to share a project I've been building — **AI Audit Evidence Analyzer**

As a technology auditor working across financial services and insurance in KSA, I've spent countless hours manually reviewing screenshots, access logs, firewall configs, and policy documents to write audit findings. I built this tool to change that.

---

**What it does:**

Upload raw audit evidence — IAM screenshots, access logs, firewall configs, policy PDFs — and get a structured IIA-standard audit finding in seconds, including:

✅ Control assessment (Effective / Partially Effective / Ineffective)
✅ Risk rating (Critical → Informational) with SAR impact framing
✅ 5-Why root cause analysis
✅ Observations written in IIA audit language
✅ Regulatory mapping (SAMA CSF, NCA-ECC, ISO 27001, PCI-DSS, PDPL)
✅ Management Action Plan template (SMART format)
✅ Policy compliance gap analysis — compares evidence against your own P&P documents
✅ Dual assessment: regulatory verdict vs. internal policy verdict
✅ PDF & JSON export ready for TeamMate / Archer

---

**Tech stack:**

🔧 Backend: Python, FastAPI, Anthropic Claude claude-opus-4-5
🎨 Frontend: React 18, Vite, Tailwind CSS
🧠 AI: Prompt caching (~90% cost reduction), two-tier model routing (Haiku for simple text, Opus for images & policies), semantic policy RAG
📄 Evidence: Handles PNG, JPG, PDF, DOCX, TXT, LOG, CSV, YAML, JSON, XML

---

**Why this matters for GRC teams:**

A typical access management finding takes 30–45 minutes to write properly — evidence review, root cause, regulatory mapping, recommendation. This tool does it in under 30 seconds, with the same IIA-standard rigour.

It's not replacing the auditor's judgement. It's eliminating the grunt work so you can spend your time on what actually matters — stakeholder conversations, risk assessment, and audit quality.

---

🔗 Open source: github.com/Raza8386/audit-evidence-analyzer

Built for IT and cybersecurity audit teams operating under SAMA CSF, NCA-ECC, PDPL, ISO 27001, and PCI-DSS in the KSA market.

If you're in technology audit, risk, or GRC — I'd love your feedback.

#ITAudit #CyberSecurity #ArtificialIntelligence #GRC #InternalAudit #SAMACS #ISO27001 #KSA #SaudiArabia #Claude #LLM #FinTech #RiskManagement #IIA #Compliance
