// ============================================================
//  src/components/ui/Toast.tsx  –  Styled react-hot-toast setup
// ============================================================
import { Toaster } from 'react-hot-toast'

export function AppToaster() {
  return (
    <Toaster
      position="top-right"
      gutter={8}
      toastOptions={{
        duration: 3500,
        style: {
          background: '#0F172A',
          color: '#F8FAFC',
          border: '1px solid #1E293B',
          borderRadius: '10px',
          padding: '10px 14px',
          fontSize: '13px',
          fontWeight: 500,
          boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.25)',
        },
        success: {
          style: {
            background: '#FFFFFF',
            color: '#0F172A',
            border: '1px solid #A7F3D0',
          },
          iconTheme: {
            primary: '#059669',
            secondary: '#ECFDF5',
          },
        },
        error: {
          style: {
            background: '#FFFFFF',
            color: '#0F172A',
            border: '1px solid #FECDD3',
          },
          iconTheme: {
            primary: '#E11D48',
            secondary: '#FFF1F2',
          },
        },
      }}
    />
  )
}
