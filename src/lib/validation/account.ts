import { z } from "zod";

/** The word the user must type to confirm deleting their account. */
export const DELETE_CONFIRM_WORD = "DELETE";

export const deleteAccountSchema = z.object({
  confirmation: z.string().trim().refine((v) => v === DELETE_CONFIRM_WORD, {
    message: `Type ${DELETE_CONFIRM_WORD} in capital letters to confirm.`,
  }),
});
