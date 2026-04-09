import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useToastStore } from '../store'
import { X, CheckCircle2, AlertCircle, Info, AlertTriangle } from 'lucide-react'

const icons = {
  success: <CheckCircle2 size={16} className="text-green-400" />,
  error:   <AlertCircle  size={16} className="text-red-400"   />,
  info:    <Info         size={16} className="text-blue-400"  />,
  warning: <AlertTriangle size={16} className="text-yellow-400" />,
}

export const Toast: React.FC = () => {
  const { toasts, removeToast } = useToastStore()

  return (
    <div className="toast-container">
      <AnimatePresence>
        {toasts.map(toast => (
          <motion.div
            key={toast.id}
            className="toast"
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
          >
            {icons[toast.type]}
            <span className="flex-1 text-sm">{toast.message}</span>
            {toast.action && (
              <button
                onClick={() => { toast.action!.onClick(); removeToast(toast.id) }}
                className="text-xs font-semibold text-anomaly-400 hover:text-anomaly-300 transition-colors px-2 py-1 rounded bg-anomaly-400/10 hover:bg-anomaly-400/20"
              >
                {toast.action.label}
              </button>
            )}
            <button
              onClick={() => removeToast(toast.id)}
              className="text-gray-500 hover:text-white transition-colors ml-1"
              aria-label="Dismiss notification"
            >
              <X size={14} />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
