import { LockKeyhole } from 'lucide-react'
import { Card } from '../../components/ui'

export default function StaffBackendPending({ description, workspace = 'Admin' }: { description: string; workspace?: string }) {
  return <Card className="!border-[#e0d2eb] !bg-white"><div className="flex items-start gap-3"><LockKeyhole className="mt-0.5 shrink-0 text-[#592e9d]" size={21} /><div><h3 className="font-bold">Authorized {workspace} API required</h3><p className="mt-1 text-sm leading-6 text-[#66576f]">{description} No protected management data is loaded and no management request is sent.</p></div></div></Card>
}
