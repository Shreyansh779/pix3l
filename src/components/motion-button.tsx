import { motion } from 'motion/react'
import { Button } from '@/components/ui/8bit/button'

/** shadcn Button with spring hover / press feedback. */
export const MotionButton = motion.create(Button)
export const press = { whileHover: { scale: 1.03 }, whileTap: { scale: 0.96 }, transition: { type: 'spring' as const, stiffness: 500, damping: 28 } }
