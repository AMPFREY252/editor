/* =========================================================
   STRATENET DOCS — templates.js
   Stratenetcomputing and Digital Media | Tel/WhatsApp: 0773252005
   7 ready-made templates. Each maps to an editor + prefilled content.
   ========================================================= */

window.SN = window.SN || {};

SN.templates = [
  {
    id: 'tpl-cv', name: 'Modern CV', editor: 'cv', icon: 'bi-person-badge', grad: 'g-blue',
    badge: 'CV', desc: 'Clean one-page resume with experience, education and skills.',
    content: {
      theme: 'navy',
      personal: { name: 'Your Full Name', role: 'Job Title / Profession', phone: '0773252005', email: 'you@email.com', address: 'Kampala, Uganda' },
      summary: 'A short professional summary: who you are, your strongest skills, and the value you bring.',
      experience: [
        { role: 'Job Title', company: 'Company Name', dates: '2023 — Present', desc: 'Describe your key achievements and responsibilities.' }
      ],
      education: [
        { school: 'School / University', dates: '2019 — 2023', detail: 'Degree, Diploma or Certificate' }
      ],
      skills: 'Communication, Teamwork, Computer Skills, Time Management',
      languages: 'English (Fluent), Luganda (Native)'
    }
  },
  {
    id: 'tpl-assignment', name: 'School Assignment', editor: 'document', icon: 'bi-mortarboard', grad: 'g-sky',
    badge: 'School', desc: 'Cover heading, question/answer structure and conclusion ready to type.',
    content: '<h1>Assignment Title</h1><p class="muted">Name: ____________ &nbsp;|&nbsp; Class: ____________ &nbsp;|&nbsp; Date: ____________</p><hr><h2>Question 1</h2><p>Start typing your answer here…</p><h2>Question 2</h2><p>Start typing your answer here…</p><h2>Conclusion</h2><p>Summarise your findings and key points.</p><p><strong>References:</strong></p><ul><li>Author, <em>Book Title</em> (Year)</li></ul>'
  }
];

/* Remaining templates pushed after the base array */
SN.templates.push(
  {
    id: 'tpl-report', name: 'Formal Report', editor: 'document', icon: 'bi-file-earmark-bar-graph', grad: 'g-purple',
    badge: 'Work', desc: 'Executive summary, findings, recommendations — structured and clean.',
    content: '<h1>Report Title</h1><p class="muted">Prepared by: Your Name &nbsp;|&nbsp; Date: ' + new Date().toLocaleDateString() + '</p><hr><h2>1. Executive Summary</h2><p>Brief overview of the report purpose, scope and main conclusion.</p><h2>2. Introduction</h2><p>Background and objectives of this report.</p><h2>3. Findings</h2><p>Present your key findings. Use lists and tables where helpful.</p><ul><li>Finding one…</li><li>Finding two…</li></ul><h2>4. Recommendations</h2><ol><li>Recommendation one…</li><li>Recommendation two…</li></ol><h2>5. Conclusion</h2><p>Final summary of the report.</p>'
  },
  {
    id: 'tpl-thesis', name: 'University Thesis', editor: 'latex', icon: 'bi-mortarboard-fill', grad: 'g-navy',
    badge: 'Academic', desc: 'LaTeX-style academic paper: title page, abstract, numbered chapters.',
    content: { title: 'Research Thesis Title', author: 'Your Name', course: 'Course / Department', abstract: 'A concise abstract summarising the research problem, method, results and conclusion.', sections: [{ heading: 'Introduction', text: 'Introduce the research problem, motivation and objectives.' }, { heading: 'Literature Review', text: 'Summarise the key prior work.' }, { heading: 'Methodology', text: 'Describe your methods, data and analysis approach.' }, { heading: 'Results and Discussion', text: 'Present and interpret your results.' }, { heading: 'Conclusion', text: 'State conclusions and recommendations for future work.' }] }
  }
);

SN.templates.push(
  {
    id: 'tpl-proposal', name: 'Business Proposal', editor: 'document', icon: 'bi-briefcase', grad: 'g-green',
    badge: 'Business', desc: 'Problem, solution, pricing and timeline — win the client.',
    content: '<h1>Business Proposal</h1><p class="muted">Prepared for: Client Name &nbsp;|&nbsp; By: Your Company &nbsp;|&nbsp; Date: ' + new Date().toLocaleDateString() + '</p><hr><h2>1. The Problem</h2><p>Describe the client challenge you are solving.</p><h2>2. Our Solution</h2><p>Explain your product or service and why it fits.</p><h2>3. Scope of Work</h2><ul><li>Deliverable one</li><li>Deliverable two</li></ul><h2>4. Pricing</h2><table><thead><tr><th>Item</th><th>Cost</th></tr></thead><tbody><tr><td>Service package</td><td>UGX 000,000</td></tr></tbody></table><h2>5. Timeline</h2><p>Start date, milestones and delivery.</p>'
  },
  {
    id: 'tpl-invoice', name: 'Invoice', editor: 'sheet', icon: 'bi-receipt', grad: 'g-gold',
    badge: 'Business', desc: 'Spreadsheet invoice with auto-calculating totals (SUM formula ready).',
    content: {
      cols: 6, rows: 40,
      cells: {
        A1: { v: 'INVOICE' }, A2: { v: 'From: Your Business — Tel 0773252005' }, A3: { v: 'To: Client Name' }, A4: { v: 'Date: ' + new Date().toLocaleDateString() },
        A6: { v: 'Item', b: true }, B6: { v: 'Qty', b: true }, C6: { v: 'Unit Price', b: true }, D6: { v: 'Amount', b: true },
        A7: { v: 'Service / Product 1' }, B7: { v: 1 }, C7: { v: 50000 }, D7: { f: '=B7*C7' },
        A8: { v: 'Service / Product 2' }, B8: { v: 2 }, C8: { v: 25000 }, D8: { f: '=B8*C8' },
        A9: { v: 'Service / Product 3' }, B9: { v: 1 }, C9: { v: 30000 }, D9: { f: '=B9*C9' },
        C11: { v: 'TOTAL', b: true }, D11: { f: '=SUM(D7:D9)', b: true }
      }
    }
  },
  {
    id: 'tpl-letter', name: 'Official Letter', editor: 'document', icon: 'bi-envelope-paper', grad: 'g-blue',
    badge: 'Office', desc: 'Formal letter layout: addresses, salutation, body and signature.',
    content: '<p style="text-align:right">' + new Date().toLocaleDateString() + '</p><p><strong>From:</strong><br>Your Name<br>Your Address<br>Tel: 0773252005</p><p><strong>To:</strong><br>Recipient Name<br>Recipient Address</p><p>Dear Sir/Madam,</p><p><strong>RE: SUBJECT OF THE LETTER</strong></p><p>State the purpose of your letter clearly in the first paragraph. Provide the details in the body.</p><p>Close politely and state any action you expect.</p><p>Yours faithfully,<br><br><strong>Your Name</strong><br><em>Position / Title</em></p>'
  }
);

SN.templateById = function (id) {
  for (var i = 0; i < SN.templates.length; i++) if (SN.templates[i].id === id) return SN.templates[i];
  return null;
};