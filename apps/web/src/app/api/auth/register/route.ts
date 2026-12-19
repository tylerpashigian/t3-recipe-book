import { z } from "zod";
import { Prisma } from "@prisma/client";

import { prisma } from "../../../../server/db";
import { hashPassword } from "~/utils/conversions";
import { parseRequestBody } from "~/utils/api";

const CreateUserRequest = z.object({
  username: z.string(),
  password: z.string().min(6),
});

export async function POST(req: Request) {
  try {
    const { username, password } = await parseRequestBody(
      req,
      CreateUserRequest,
    );
    const publicUser = await prisma.user.create({
      data: { username, password: hashPassword(password) },
      select: { id: true, username: true },
    });

    return Response.json({ publicUser }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError || error instanceof SyntaxError) {
      return Response.json({ message: "Invalid registration" }, { status: 400 });
    }

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return Response.json({ message: "Username unavailable" }, { status: 400 });
    }

    return Response.json({ message: "Unable to register" }, { status: 500 });
  }
}
