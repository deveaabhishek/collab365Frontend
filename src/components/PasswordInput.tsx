import { useId, useState, type ComponentProps } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { Input } from './ui'

type PasswordInputProps = Omit<ComponentProps<typeof Input>, 'type'> & { label: string }

export function PasswordInput({ label, id, className = '', ...props }: PasswordInputProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const [visible, setVisible] = useState(false)
  const Icon = visible ? EyeOff : Eye

  return (
    <div className="text-sm font-medium">
      <label htmlFor={inputId} className="block">{label}</label>
      <div className="relative">
        <Input
          {...props}
          id={inputId}
          type={visible ? 'text' : 'password'}
          className={`pr-12 [&::-ms-reveal]:hidden ${className}`}
        />
        <button
          type="button"
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
          aria-controls={inputId}
          onClick={() => setVisible(previous => !previous)}
          className="password-visibility-toggle absolute inset-y-0.5 right-1 grid w-10 place-items-center rounded-lg text-violet-600 hover:bg-violet-50 hover:text-violet-800 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-violet-600"
        >
          <Icon size={18} aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
