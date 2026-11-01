// Kept for compatibility; see ./mail for the provider interface.
export { MAIL_DIR } from './mail'
import { mailAdapter } from './mail'
export const devMailAdapter = mailAdapter()
