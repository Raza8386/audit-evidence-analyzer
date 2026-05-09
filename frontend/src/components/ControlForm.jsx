/**
 * Control context input panel — framework, objective, audit area, risk appetite.
 * @param {{ form: object, onChange: (key, value) => void, policies: object[], onPolicyToggle: (id) => void }} props
 */
export default function ControlForm({ form, onChange, policies, onPolicyToggle }) {
  const frameworks = ['SAMA CSF', 'NCA-ECC', 'ISO 27001', 'PCI-DSS', 'NIST CSF', 'COBIT 2019', 'PDPL', 'Custom']
  const auditAreas = [
    'Access Management', 'Change Management', 'Incident Management',
    'Business Continuity', 'Data Protection', 'Cloud Security',
    'Network Security', 'Vendor Management', 'Physical Security', 'Custom',
  ]
  const riskLevels = ['Low', 'Medium', 'High']

  const field = (label, key, type = 'text', options = null) => (
    <div>
      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">{label}</label>
      {options ? (
        <select
          value={form[key]}
          onChange={e => onChange(key, e.target.value)}
          className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          {options.map(o => <option key={o}>{o}</option>)}
        </select>
      ) : type === 'textarea' ? (
        <textarea
          value={form[key]}
          onChange={e => onChange(key, e.target.value)}
          rows={3}
          className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
          placeholder={label}
        />
      ) : (
        <input
          type="text"
          value={form[key]}
          onChange={e => onChange(key, e.target.value)}
          className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder={label}
        />
      )}
    </div>
  )

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
          Control Objective <span className="text-red-500">*</span>
        </label>
        <textarea
          value={form.controlObjective}
          onChange={e => onChange('controlObjective', e.target.value)}
          rows={3}
          className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
          placeholder="e.g. Access to production systems is restricted to authorized personnel only"
        />
      </div>

      {field('Control ID (optional)', 'controlId')}

      <div className="grid grid-cols-2 gap-3">
        {field('Framework', 'framework', 'text', frameworks)}
        {field('Audit Area', 'auditArea', 'text', auditAreas)}
      </div>

      {field('Risk Appetite', 'riskAppetite', 'text', riskLevels)}
      {field('Additional Context (optional)', 'additionalContext', 'textarea')}

      {policies.length > 0 && (
        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">
            Relevant Policies ({form.policyDocIds?.length || 0} selected)
          </label>
          <div className="space-y-1 max-h-40 overflow-y-auto">
            {policies.map(p => (
              <label key={p.doc_id} className="flex items-center gap-2 text-xs cursor-pointer p-2 rounded hover:bg-slate-100 dark:hover:bg-slate-700">
                <input
                  type="checkbox"
                  checked={(form.policyDocIds || []).includes(p.doc_id)}
                  onChange={() => onPolicyToggle(p.doc_id)}
                  className="rounded"
                />
                <span className="truncate text-slate-700 dark:text-slate-300">{p.doc_name}</span>
                <span className="ml-auto text-slate-400 shrink-0">{p.doc_type}</span>
              </label>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
