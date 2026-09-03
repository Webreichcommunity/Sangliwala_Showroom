import { useState } from 'react'
import { ChevronDown, Edit3, Plus, Save, Search, Trash2 } from 'lucide-react'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Field, inputClassName } from '../components/ui/Field'
import { createTemplate, deleteTemplate, updateTemplate } from '../services/firestoreService'
import { cn } from '../utils/classNames'
import { templateVariables } from '../utils/templateVariables'

const emptyTemplate = {
  name: '',
  content: '',
}

export function Templates({ isSuperAdmin = false, templates = [] }) {
  const [template, setTemplate] = useState(emptyTemplate)
  const [editingTemplate, setEditingTemplate] = useState(null)
  const [expandedId, setExpandedId] = useState('')
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const visibleTemplates = templates.filter((item) =>
    String(item.name || '').toLowerCase().includes(search.trim().toLowerCase()),
  )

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

  async function saveEdit(event) {
    event.preventDefault()
    if (!editingTemplate) return
    setError('')

    if (!editingTemplate.name.trim() || !editingTemplate.content.trim()) {
      setError('Template name and message content are required.')
      return
    }

    setSaving(true)
    try {
      await updateTemplate(editingTemplate.id, {
        name: editingTemplate.name.trim(),
        content: editingTemplate.content.trim(),
      })
      setEditingTemplate(null)
      setExpandedId(editingTemplate.id)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update template.')
    } finally {
      setSaving(false)
    }
  }

  async function removeTemplate(templateId) {
    if (!window.confirm('Delete this template?')) return
    setError('')
    try {
      await deleteTemplate(templateId)
      if (expandedId === templateId) setExpandedId('')
      if (editingTemplate?.id === templateId) setEditingTemplate(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete template.')
    }
  }

  return (
    <div className="grid gap-5">
      <div>
        <h1 className="text-2xl font-black tracking-normal text-[#18181B]">Templates</h1>
        <p className="mt-1 text-sm font-semibold text-[#71717A]">Create reusable WhatsApp messages for customer follow-up.</p>
      </div>

      {isSuperAdmin ? (
        <Card className="p-4 sm:p-5" glass>
          <form className="grid gap-4" onSubmit={saveTemplate}>
            <div className="grid gap-3 lg:grid-cols-[.7fr_1fr_auto] lg:items-end">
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
                  className={`${inputClassName} min-h-11 resize-none py-3 leading-6`}
                  onChange={(event) => setTemplate((current) => ({ ...current, content: event.target.value }))}
                  placeholder="Hello {{name}}, thank you for shopping with Sangliwala Showroom."
                  value={template.content}
                />
              </Field>
              <Button className="w-full lg:w-auto" disabled={saving} type="submit" variant="secondary">
                <Plus className="h-4 w-4" />
                {saving ? 'Saving...' : 'Save'}
              </Button>
            </div>
            {error ? <p className="text-sm font-semibold text-[#DC2626]">{error}</p> : null}
          </form>
        </Card>
      ) : null}

      <Card className="p-3" glass>
        <div className="flex items-center gap-3 rounded-xl border border-white/70 bg-white px-3 py-2">
          <Search className="h-4 w-4 text-[#71717A]" />
          <input
            className="h-10 w-full bg-transparent text-base font-semibold outline-none placeholder:text-[#71717A] sm:text-sm"
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search templates by name..."
            type="search"
            value={search}
          />
        </div>
      </Card>

      {isSuperAdmin && editingTemplate ? (
        <Card className="p-4 sm:p-5" glass>
          <form className="grid gap-4" onSubmit={saveEdit}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-black text-[#18181B]">Edit Template</h2>
              <Button onClick={() => setEditingTemplate(null)} variant="ghost">Cancel</Button>
            </div>
            <Field label="Template Name">
              <input
                className={inputClassName}
                onChange={(event) => setEditingTemplate((current) => ({ ...current, name: event.target.value }))}
                value={editingTemplate.name || ''}
              />
            </Field>
            <Field label="Message Content">
              <textarea
                className={`${inputClassName} min-h-32 resize-none py-3 leading-6`}
                onChange={(event) => setEditingTemplate((current) => ({ ...current, content: event.target.value }))}
                value={editingTemplate.content || ''}
              />
            </Field>
            <Button className="w-full sm:w-fit" disabled={saving} type="submit">
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </form>
        </Card>
      ) : null}

      <Card className="overflow-hidden">
        <div className={cn(
          'hidden gap-3 border-b border-[#E4E4E7] bg-zinc-50 px-4 py-3 text-xs font-black uppercase tracking-wide text-[#71717A] sm:grid',
          isSuperAdmin ? 'grid-cols-[1fr_auto_auto]' : 'grid-cols-1',
        )}>
          <span>Template Name</span>
          {isSuperAdmin ? <span>Edit</span> : null}
          {isSuperAdmin ? <span>Delete</span> : null}
        </div>
        <div className="divide-y divide-[#E4E4E7]">
          {visibleTemplates.length ? visibleTemplates.map((item) => {
            const expanded = expandedId === item.id
            return (
              <div className="bg-white" key={item.id}>
                <div className={cn(
                  'grid gap-3 px-4 py-3 sm:items-center',
                  isSuperAdmin ? 'sm:grid-cols-[1fr_auto_auto]' : 'sm:grid-cols-1',
                )}>
                  <button
                    className="flex min-w-0 items-center justify-between gap-3 rounded-lg px-1 py-1 text-left font-black text-[#18181B] hover:text-[#E11D2E]"
                    onClick={() => setExpandedId(expanded ? '' : item.id)}
                    type="button"
                  >
                    <span className="truncate">{item.name}</span>
                    <ChevronDown className={cn('h-4 w-4 shrink-0 transition', expanded && 'rotate-180')} />
                  </button>
                  {isSuperAdmin ? (
                    <>
                      <Button className="min-h-10 px-3" onClick={() => setEditingTemplate(item)} variant="secondary">
                        <Edit3 className="h-4 w-4" />
                        Edit
                      </Button>
                      <Button className="min-h-10 px-3 text-[#DC2626]" onClick={() => removeTemplate(item.id)} variant="secondary">
                        <Trash2 className="h-4 w-4" />
                        Delete
                      </Button>
                    </>
                  ) : null}
                </div>
                {expanded ? (
                  <pre className="mx-4 mb-4 whitespace-pre-wrap rounded-lg border border-[#E4E4E7] bg-zinc-50 p-4 font-sans text-sm font-semibold leading-6 text-[#18181B]">
                    {item.content}
                  </pre>
                ) : null}
              </div>
            )
          }) : (
            <p className="px-5 py-8 text-sm font-semibold text-[#71717A]">
              No templates found. Add or search another message above.
            </p>
          )}
        </div>
      </Card>

      <Card className="p-4">
        <h2 className="mb-3 text-sm font-black uppercase tracking-wide text-[#71717A]">Variables</h2>
        <div className="flex flex-wrap gap-2">
          {templateVariables.map((variable) => (
            <span className="rounded-full border border-[#E4E4E7] bg-zinc-50 px-3 py-1.5 text-xs font-bold text-[#18181B]" key={variable.key} title={variable.label}>
              {variable.key}
            </span>
          ))}
        </div>
      </Card>
    </div>
  )
}
