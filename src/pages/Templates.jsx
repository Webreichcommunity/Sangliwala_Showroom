import { useState } from 'react'
import { CheckCircle2, FileText, Plus } from 'lucide-react'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Field, inputClassName } from '../components/ui/Field'
import { createTemplate } from '../services/firestoreService'
import { templateVariables } from '../utils/templateVariables'

const emptyTemplate = {
  name: '',
  content: '',
}

export function Templates({ templates = [] }) {
  const [template, setTemplate] = useState(emptyTemplate)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function saveTemplate(event) {
    event.preventDefault()
    setError('')

    if (!template.name.trim() || !template.content.trim()) {
      setError('Template name and message content are required.')
      return
    }

    setSaving(true)
    try {
      await createTemplate({
        name: template.name.trim(),
        content: template.content.trim(),
      })
      setTemplate(emptyTemplate)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save template.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="grid gap-5">
      <div>
        <h1 className="text-2xl font-black tracking-normal text-[#18181B]">Templates</h1>
        <p className="mt-1 text-sm font-semibold text-[#71717A]">Create reusable WhatsApp messages for customer follow-up.</p>
      </div>

      <Card className="p-5" glass>
        <form className="grid gap-4" onSubmit={saveTemplate}>
          <Field label="Template Name">
            <input
              className={inputClassName}
              onChange={(event) => setTemplate((current) => ({ ...current, name: event.target.value }))}
              placeholder="Thank You Message"
              value={template.name}
            />
          </Field>
          <Field label="Message Content">
            <textarea
              className={`${inputClassName} min-h-32 resize-none py-3 leading-6`}
              onChange={(event) => setTemplate((current) => ({ ...current, content: event.target.value }))}
              placeholder="Hello {{name}}, thank you for shopping with Sangliwala Showroom."
              value={template.content}
            />
          </Field>
          {error ? <p className="text-sm font-semibold text-[#DC2626]">{error}</p> : null}
          <Button className="w-fit" disabled={saving} type="submit" variant="secondary">
            <Plus className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Template'}
          </Button>
        </form>
      </Card>

      <Card className="p-5">
        <h2 className="mb-3 text-sm font-black uppercase tracking-wide text-[#71717A]">Available Variables</h2>
        <div className="flex flex-wrap gap-2">
          {templateVariables.map((variable) => (
            <span
              className="rounded-full border border-[#E4E4E7] bg-zinc-50 px-3 py-1.5 text-xs font-bold text-[#18181B]"
              key={variable.key}
              title={variable.label}
            >
              {variable.key}
            </span>
          ))}
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        {templates.length ? (
          templates.map((item) => (
            <Card className="p-5" key={item.id}>
              <div className="mb-4 flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-zinc-100 text-zinc-700">
                    <FileText className="h-5 w-5" />
                  </span>
                  <div>
                    <h2 className="font-black text-[#18181B]">{item.name}</h2>
                    <p className="mt-1 text-xs font-bold text-[#71717A]">Firestore template</p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2.5 py-1 text-xs font-black text-[#16A34A]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Active
                </span>
              </div>
              <pre className="whitespace-pre-wrap rounded-lg border border-[#E4E4E7] bg-zinc-50 p-4 font-sans text-sm font-semibold leading-6 text-[#18181B]">
                {item.content}
              </pre>
            </Card>
          ))
        ) : (
          <Card className="p-5 lg:col-span-2">
            <p className="text-sm font-semibold text-[#71717A]">
              No templates saved yet. Add your own first message above.
            </p>
          </Card>
        )}
      </div>
    </div>
  )
}
