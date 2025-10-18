import { ExecArgs } from "@medusajs/framework/types"
import seedCpqRules from "./seed-cpq"

export default async function ({ container }: ExecArgs) {
  await seedCpqRules(container)
}
