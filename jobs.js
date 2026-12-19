/* Job-based template suggestions. Browser only (not part of the server bundles).
   Each category has ordered styles, a photo hint ('with' | 'without' | ''), and a short tip.
   A job can override any of them with [styles, photo, tip]. */
export const JOB_CATEGORIES = [
  { id:'admin', name:'Administrative & Office', styles:['Traditional','Contemporary','ATS'], photo:'',
    tip:'Offices usually like a neat, classic resume. Pick Traditional, or ATS if you apply through online forms.',
    jobs:['Administrative Assistant','Office Clerk','Data Entry Specialist','Executive Assistant','Office Manager','Receptionist','Secretary','Document Controller','Records Officer','Operations Assistant'],
    over:{ 'Data Entry Specialist':[['ATS','Traditional','Contemporary'],'without'], 'Document Controller':[['ATS','Traditional','Contemporary'],'without'], 'Receptionist':[['Contemporary','Traditional','ATS'],'with'], 'Executive Assistant':[['Contemporary','Traditional','ATS'],''] } },
  { id:'cs', name:'Customer Service & BPO', styles:['ATS','Contemporary','Traditional'], photo:'without',
    tip:'Call centers and BPOs often screen resumes with software first, so a clean ATS style is the safest start.',
    jobs:['Customer Service Representative','Technical Support Representative','Call Center Agent','Chat Support Specialist','Email Support Specialist','Customer Success Specialist','Help Desk Support','Account Support Specialist','Virtual Assistant','Client Relations Officer'],
    over:{ 'Client Relations Officer':[['Contemporary','Traditional','ATS'],''], 'Customer Success Specialist':[['Contemporary','ATS','Traditional'],'without'], 'Virtual Assistant':[['Contemporary','ATS','Creative'],'without'] } },
  { id:'it', name:'Information Technology', styles:['ATS','Contemporary'], photo:'without',
    tip:'Tech employers care about skills and projects. A one-column ATS or a clean Contemporary style works best.',
    jobs:['IT Support Specialist','IT Technician','Network Administrator','Systems Administrator','Software Developer','Web Developer','Front-End Developer','Back-End Developer','UI/UX Designer','Database Administrator'],
    over:{ 'Web Developer':[['Contemporary','ATS','Creative'],'without'], 'Front-End Developer':[['Contemporary','Creative','ATS'],'without'], 'UI/UX Designer':[['Creative','Contemporary'],'', 'Designers can show some personality. Keep it tidy and easy to scan.'] } },
  { id:'sales', name:'Sales & Marketing', styles:['Contemporary','Creative'], photo:'',
    tip:'Sales and marketing resumes can stand out a little. Contemporary is balanced, Creative shows more personality.',
    jobs:['Sales Representative','Sales Associate','Account Manager','Business Development Officer','Marketing Assistant','Digital Marketing Specialist','Social Media Manager','SEO Specialist','Brand Manager','Sales Coordinator'],
    over:{ 'Social Media Manager':[['Creative','Contemporary'],''], 'Digital Marketing Specialist':[['Creative','Contemporary','ATS'],''], 'Brand Manager':[['Creative','Contemporary'],''], 'SEO Specialist':[['Contemporary','ATS','Creative'],'without'], 'Sales Coordinator':[['Contemporary','Traditional','ATS'],''], 'Account Manager':[['Contemporary','Traditional','ATS'],''] } },
  { id:'fin', name:'Accounting & Finance', styles:['Traditional','ATS','Contemporary'], photo:'without',
    tip:'Finance is a conservative field. Choose a Traditional or ATS style with a calm colour.',
    jobs:['Accounting Assistant','Accountant','Bookkeeper','Accounts Payable Specialist','Accounts Receivable Specialist','Payroll Officer','Financial Analyst','Billing Specialist','Audit Associate','Finance Manager'],
    over:{ 'Finance Manager':[['Traditional','Contemporary','ATS'],''] } },
  { id:'health', name:'Healthcare & Medical', styles:['Traditional','Contemporary'], photo:'',
    tip:'Hospitals and clinics like a professional, easy-to-read page. Traditional is the safe choice.',
    jobs:['Registered Nurse','Medical Assistant','Healthcare Assistant','Medical Secretary','Medical Receptionist','Pharmacy Assistant','Pharmacist','Medical Technologist','Caregiver','Healthcare Administrator'],
    over:{ 'Medical Receptionist':[['Contemporary','Traditional'],'with'], 'Medical Secretary':[['Traditional','Contemporary','ATS'],''], 'Healthcare Administrator':[['Traditional','Contemporary','ATS'],'without'], 'Pharmacist':[['Traditional','Contemporary','ATS'],'without'] } },
  { id:'eng', name:'Engineering & Technical', styles:['Contemporary','Traditional','ATS'], photo:'without',
    tip:'Engineering and technical employers want clear skills, licences and projects. Keep the layout simple.',
    jobs:['Civil Engineer','Electrical Engineer','Mechanical Engineer','Electronics Technician','Auto Mechanic','Maintenance Technician','Quality Assurance Inspector','Site Engineer','Safety Officer','Project Engineer'],
    over:{ 'Auto Mechanic':[['Traditional','ATS','Contemporary'],''], 'Maintenance Technician':[['Traditional','ATS','Contemporary'],''] } },
  { id:'hosp', name:'Hospitality, Food & Tourism', styles:['Contemporary','Creative','Traditional'], photo:'with',
    tip:'Guest-facing jobs often like a friendly look and sometimes a photo. Check the job post to see if one is asked for.',
    jobs:['Hotel Receptionist','Hotel Manager','Front Desk Officer','Waiter / Waitress','Barista','Chef','Cook','Housekeeping Staff','Restaurant Supervisor','Travel Consultant'],
    over:{ 'Hotel Manager':[['Traditional','Contemporary'],''], 'Restaurant Supervisor':[['Contemporary','Traditional'],''], 'Housekeeping Staff':[['Traditional','Contemporary','ATS'],''], 'Cook':[['Traditional','Contemporary','ATS'],''] } },
  { id:'edu', name:'Education & Training', styles:['Traditional','Contemporary'], photo:'',
    tip:'Schools like a tidy, professional resume. Traditional works well for teachers and school staff.',
    jobs:['Elementary Teacher','High School Teacher','College Instructor','Teaching Assistant','Tutor','Preschool Teacher','Training Specialist','Academic Coordinator','School Administrator','Learning and Development Specialist'],
    over:{ 'Learning and Development Specialist':[['Contemporary','ATS','Traditional'],'without'], 'Training Specialist':[['Contemporary','Traditional','ATS'],''], 'Preschool Teacher':[['Contemporary','Traditional','Creative'],''] } },
  { id:'log', name:'Logistics, Skilled Labor & Others', styles:['ATS','Traditional'], photo:'',
    tip:'Keep it simple and clear: one column, short lines, licences and certificates easy to find.',
    jobs:['Warehouse Associate','Warehouse Supervisor','Delivery Driver','Professional Driver','Forklift Operator','Logistics Coordinator','Procurement Officer','Construction Worker','Electrician','Security Guard'],
    over:{ 'Logistics Coordinator':[['Contemporary','ATS','Traditional'],'without'], 'Procurement Officer':[['Traditional','ATS','Contemporary'],'without'] } }
];

export function allJobs(){
  var out = [];
  JOB_CATEGORIES.forEach(function(c){ c.jobs.forEach(function(j){ out.push({job:j, cat:c.id}); }); });
  return out;
}

export function findJob(name){
  if (!name) return null;
  var n = String(name).trim().toLowerCase();
  for (var i = 0; i < JOB_CATEGORIES.length; i++){
    var c = JOB_CATEGORIES[i];
    for (var k = 0; k < c.jobs.length; k++) if (c.jobs[k].toLowerCase() === n) return recommend(c, c.jobs[k]);
  }
  return null;
}

export function recommend(cat, job){
  var o = (cat.over && cat.over[job]) || [];
  return { job:job, cat:cat.id, catName:cat.name, styles:o[0] || cat.styles, photo:o[1] !== undefined ? o[1] : cat.photo, tip:o[2] || cat.tip };
}

export function photoAdvice(r){
  if (r.photo === 'with') return 'A photo is common for this kind of job. Check the job post first.';
  if (r.photo === 'without') return 'A no-photo style is usually the safer pick. Add a photo only if the job post asks for one.';
  return 'Photo or no photo both work. Follow what the job post asks for.';
}

/* Templates for a job: filtered to the suggested styles, best style first, preferred photo choice first. */
export function pickFor(r, templates){
  var rank = {}; r.styles.forEach(function(s, i){ rank[s] = i; });
  return templates.filter(function(t){ return rank[t.style] !== undefined; }).map(function(t, i){ return {t:t, i:i}; })
    .sort(function(a, b){
      var pa = r.photo ? ((r.photo === 'with') === a.t.photo ? 0 : 1) : 0, pb = r.photo ? ((r.photo === 'with') === b.t.photo ? 0 : 1) : 0;
      return rank[a.t.style] - rank[b.t.style] || pa - pb || a.i - b.i;
    }).map(function(x){ return x.t; });
}
