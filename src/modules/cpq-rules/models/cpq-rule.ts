import { model } from "@medusajs/framework/utils"

export const CpqRule = model.define("cpq_rule", {
  id: model.id().primaryKey(),
  name: model.text(),
  description: model.text().nullable(),

  // Rule type: require, exclude, set_price, apply_discount
  action: model.enum(["require", "exclude", "set_price", "apply_discount"]),

  // Conditions stored as JSON
  conditions: model.json(),

  // Value for the action (product_id, percentage, etc)
  action_value: model.text().nullable(),

  // Priority (higher = evaluated first)
  priority: model.number().default(0),

  // Active/inactive
  active: model.boolean().default(true),

  // Metadata for custom data
  metadata: model.json().nullable(),
})
