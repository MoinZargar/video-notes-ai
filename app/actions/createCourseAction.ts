"use server"
import { createCourseSchema } from "@/lib/schemas/createCourseSchema";
import db from "@/lib/prisma";
import { authOptions } from "@/lib/auth";
import { getServerSession } from "next-auth";
import { CreateCourseFormData } from "@/types/forms";

export async function createCourse(values: CreateCourseFormData) {
    const session = await getServerSession(authOptions);
    try {
        if (!session?.user) {
            return { error: "Unauthorized request" };
        }

        const validatedFields = createCourseSchema.safeParse(values);
        if (!validatedFields.success) {
            return { error: "Invalid fields" };
        }
        const { name, description } = validatedFields.data;
        //check if course already exists
        const courseExists = await db.course.findFirst({
            where: { name, userId: Number(session.user.id) }
        })
        if (courseExists) {
            return { error: "Course already exists" };
        }
        const course = await db.course.create({
            data: { name, description, userId: Number(session.user.id) },
        });

        if (!course) {
            return { error: "Failed to create course" };
        }
        return { success: "Course created successfully", course };


    } catch (error:any) {
        console.error("Create course error:", error);
        if (error.code === 'P2002') {
            return { error: "Course already exists" };
        }
        return { error: error?.message || "Something went wrong while creating course" };
    }
    finally {
        console.log("User ", session?.user?.email)
    }

}
