"use server";

import { revalidatePath } from "next/cache";
import db from "./db";
import { Issue, validateAll } from "./validation";
import { redirect } from "next/navigation";
import { PrismaClientKnownRequestError } from "@prisma/client/runtime/library";
import {
  authSchema,
  bannerSchema,
  contactSchema,
  messageSchema,
  competitionSchema,
  newsSchema,
  registerSchema,
  userSchema,
  changePasswordSchema,
  activitySchema,
  faqSchema,
} from "./schemas";
import { deleteFile, uploadFile } from "./storage";
import { v4 as uuid } from "uuid";
import bcrypt from "bcrypt";
import { Prisma, User } from "@prisma/client";
import { signToken, verifyToken } from "./token";
import { parseCourseSave, validCourseImage } from "./courseSaveValidation";
import { validateCourseHeroLimits } from "./courseInputLimit";
import { normalizeCourseRegistrationUrl } from "./courseRegistrationUrl";

// Import
export const importAction = async (model: Prisma.ModelName, data: any) => {
  try {
    data = JSON.parse(data);
    if (model === "Banner") {
      for (let item of data) {
        await db.banner.upsert({ where: { name: item.name }, update: item, create: item });
      }
    } else if (model === "Activity") {
      for (let item of data) {
        await db.activity.upsert({ where: { title: item.title }, update: item, create: item });
      }
    } else if (model === "Course") {
      for (const item of data) {
        if (item.registrationUrl !== undefined) {
          const url = normalizeCourseRegistrationUrl(item.registrationUrl);
          if (url === undefined) return { message: "error" };
          item.registrationUrl = url;
        }
      }
      for (const item of data) {
        await db.course.upsert({ where: { name: item.name }, update: item, create: item });
      }
    } else if (model === "News") {
      for (let item of data) {
        await db.news.upsert({ where: { title: item.title }, update: item, create: item });
      }
    } else if (model === "Competition") {
      for (let item of data) {
        await db.competition.upsert({ where: { title: item.title }, update: item, create: item });
      }
    } else if (model === "Contact") {
      for (let item of data) {
        await db.contact.upsert({ where: { title: item.title }, update: item, create: item });
      }
    } else if (model === "Faq") {
      for (let item of data) {
        await db.faq.upsert({ where: { question: item.question }, update: item, create: item });
      }
    } else if (model === "Message") {
      for (let item of data) {
        await db.message.upsert({ where: { id: item.id }, update: item, create: item });
      }
    } else if (model === "Register") {
      for (let item of data) {
        await db.register.upsert({ where: { id: item.id }, update: item, create: item });
      }
    } else {
      for (let item of data) {
        await db.user.upsert({ where: { username: item.username }, update: item, create: item });
      }
    }
    revalidatePath(`/admin`);
    return { message: "success" };
  } catch {
    return { message: "error" };
  }
};

// Banner
export const bannerSaveAction = async (_prevState: any, formData: FormData) => {
  const origin = formData.get("origin") as string;
  const rawData = Object.keys(bannerSchema).reduce(
    (obj, key) => Object.assign(obj, { [key]: formData.get(key) }),
    {}
  ) as { [key in keyof typeof bannerSchema]: string };
  const issues = validateAll(rawData, bannerSchema);
  if (issues.length) {
    return { issues };
  } else {
    try {
      const data = { ...rawData, order: Number(rawData.order) };
      if (origin) {
        if (data.image.startsWith("data:")) {
          const oldUrls = await db.banner.findUnique({
            where: { name: origin },
            select: { image: true },
          });
          if (oldUrls) {
            await deleteFile(oldUrls.image);
            data.image = await uploadFile(`banners/${data.name}.jpeg`, data.image);
          }
        }
        await db.banner.update({ where: { name: origin }, data });
      } else {
        data.image = await uploadFile(`banners/${data.name}.jpeg`, data.image);
        await db.banner.create({ data });
      }
      revalidatePath("/admin/banners");
      redirect("/admin/banners");
    } catch (error) {
      if (error instanceof PrismaClientKnownRequestError && error.code === "P2002") {
        // Unique constraint error
        const issue: Issue = { path: "name", message: "Tên này đã tồn tại" };
        return { issues: [issue] };
      } else {
        throw error;
      }
    }
  }
};
export const bannerDeleteAction = async (name: string) => {
  const oldUrls = await db.banner.findUnique({ where: { name }, select: { image: true } });
  if (oldUrls) await deleteFile(oldUrls.image);
  await db.banner.delete({ where: { name } });
  revalidatePath("/admin/banners");
};

// Activity
export const activitySaveAction = async (_prevState: any, formData: FormData) => {
  const origin = formData.get("origin") as string;
  const rawData = Object.keys(activitySchema).reduce(
    (obj, key) => Object.assign(obj, { [key]: formData.get(key) }),
    {}
  ) as { [key in keyof typeof activitySchema]: string };
  const issues = validateAll(rawData, activitySchema);
  if (issues.length) {
    return { issues };
  } else {
    try {
      const data = { ...rawData, order: Number(rawData.order) };
      if (origin) {
        if (data.image.startsWith("data:")) {
          const oldUrls = await db.activity.findUnique({
            where: { title: origin },
            select: { image: true },
          });
          if (oldUrls) {
            await deleteFile(oldUrls.image);
            data.image = await uploadFile(`activities/${data.title}.jpeg`, data.image);
          }
        }
        await db.activity.update({ where: { title: origin }, data });
      } else {
        data.image = await uploadFile(`activities/${data.title}.jpeg`, data.image);
        await db.activity.create({ data });
      }
      revalidatePath("/admin/activities");
      redirect("/admin/activities");
    } catch (error) {
      if (error instanceof PrismaClientKnownRequestError && error.code === "P2002") {
        // Unique constraint error
        const issue: Issue = { path: "title", message: "Tên này đã tồn tại" };
        return { issues: [issue] };
      } else {
        throw error;
      }
    }
  }
};
export const activityDeleteAction = async (title: string) => {
  const oldUrls = await db.activity.findUnique({ where: { title }, select: { image: true } });
  if (oldUrls) await deleteFile(oldUrls.image);
  await db.activity.delete({ where: { title } });
  revalidatePath("/admin/activities");
};

// Course
export const courseSaveAction = async (_prevState: unknown, formData: FormData) => {
  const session = await verifyToken();
  if (session.payload.role !== "ROOT" && session.payload.role !== "ADMIN") throw new Error("Unauthorized");
  const { issues, origin, data, sections, layout } = parseCourseSave(formData);
  if (issues.length) return { issues };

  const fail = (path: string, message: string) => ({ issues: [{ path, message }] });
  let old;
  try {
    old = origin ? await db.course.findUnique({
      where: { name: origin },
      select: { thumbnail: true, gallery: true, brief: true, subject: true, ageRange: true, duration: true, topics: { select: { id: true } }, faqs: { select: { id: true } } },
    }) : null;
  } catch {
    console.error("Course lookup failed");
    return fail("form", "Không thể tải khóa học. Vui lòng thử lại.");
  }
  if (origin && !old) return fail("form", "Không tìm thấy khóa học. Vui lòng tải lại trang.");
  const heroValues = { brief: data.brief, ...(layout ? { subject: layout.subject, ageRange: layout.ageRange, duration: layout.duration } : {}) };
  const heroIssues = validateCourseHeroLimits(heroValues, old);
  if (heroIssues.length) return { issues: heroIssues };
  const owned = (rows: { id?: string }[], existing: { id: string }[]) => {
    const ids = new Set(existing.map(row => row.id.toLowerCase()));
    return rows.every(row => !row.id || ids.has(row.id.toLowerCase()));
  };
  if (layout && (!owned(layout.topics, old?.topics ?? []) || !owned(layout.faqs, old?.faqs ?? []))) {
    return fail("form", "Một mục không thuộc khóa học này. Vui lòng tải lại trang.");
  }
  const existing = new Set(old ? [old.thumbnail, ...old.gallery] : []);
  if (!validCourseImage(data.thumbnail, existing)) return fail("thumbnail", "Hình ảnh không hợp lệ.");
  if (!data.gallery.every(image => validCourseImage(image, existing))) return fail("gallery", "Hình ảnh không hợp lệ.");

  const uploaded: string[] = [];
  try {
    if (!existing.has(data.thumbnail)) {
      data.thumbnail = await uploadFile(`courses/${uuid()}.jpeg`, data.thumbnail);
      uploaded.push(data.thumbnail);
    }
    for (let i = 0; i < data.gallery.length; i++) {
      if (!existing.has(data.gallery[i])) {
        data.gallery[i] = await uploadFile(`courses/${uuid()}.jpeg`, data.gallery[i]);
        uploaded.push(data.gallery[i]);
      }
    }
    await db.$transaction(async tx => {
      if (origin) {
        await tx.$queryRaw`SELECT name FROM \"Course\" WHERE name = ${origin} FOR UPDATE`;
        const current = await tx.course.findUniqueOrThrow({
          where: { name: origin },
          select: { thumbnail: true, gallery: true, brief: true, subject: true, ageRange: true, duration: true, topics: { select: { id: true } }, faqs: { select: { id: true } } },
        });
        if (current.thumbnail !== old!.thumbnail || JSON.stringify(current.gallery) !== JSON.stringify(old!.gallery) ||
            validateCourseHeroLimits(heroValues, current).length > 0 ||
            (layout && (!owned(layout.topics, current.topics) || !owned(layout.faqs, current.faqs)))) {
          throw new Error("COURSE_CONFLICT");
        }
        if (origin !== data.name) {
          // The deployed FK may differ from Prisma's schema. Never attempt a rename
          // unless every referencing FK actually cascades, including Register.
          const [fk] = await tx.$queryRaw<{ safe: boolean }[]>`
            SELECT EXISTS (
              SELECT 1 FROM pg_constraint c
              JOIN pg_class r ON r.oid = c.conrelid
              WHERE c.contype = 'f' AND c.confrelid = '\"Course\"'::regclass
                AND r.oid = '\"Register\"'::regclass AND c.confupdtype = 'c'
                AND c.conkey = ARRAY[(SELECT attnum FROM pg_attribute WHERE attrelid = r.oid AND attname = 'courseId')]::smallint[]
                AND c.confkey = ARRAY[(SELECT attnum FROM pg_attribute WHERE attrelid = c.confrelid AND attname = 'name')]::smallint[]
            ) AND NOT EXISTS (
              SELECT 1 FROM pg_constraint c
              WHERE c.contype = 'f' AND c.confrelid = '\"Course\"'::regclass AND c.confupdtype <> 'c'
            ) AS safe`;
          if (!fk?.safe) throw new Error("COURSE_RENAME_UNSAFE");
        }
        await tx.course.update({ where: { name: origin }, data: {
          ...data,
          ...(layout ? {
            layoutVersion: 1, subject: layout.subject, ageRange: layout.ageRange, duration: layout.duration,
            level: layout.level, levelBars: layout.levelBars, layoutOverview: layout.layoutOverview,
            skills: layout.skills, outcome: layout.outcome,
          } : { sections: sections! }),
        } });
      } else {
        await tx.course.create({ data: {
          ...data, overview: "", organization: "", description: "",
          ...(layout ? {
            layoutVersion: 1, subject: layout.subject, ageRange: layout.ageRange, duration: layout.duration,
            level: layout.level, levelBars: layout.levelBars, layoutOverview: layout.layoutOverview,
            skills: layout.skills, outcome: layout.outcome,
          } : { sections: sections! }),
        } });
      }
      if (layout) {
        await tx.courseTopic.deleteMany({ where: { courseId: data.name } });
        await tx.courseFaq.deleteMany({ where: { courseId: data.name } });
        if (layout.topics.length) await tx.courseTopic.createMany({ data: layout.topics.map(row => ({ ...row, id: row.id ?? uuid(), courseId: data.name })) });
        if (layout.faqs.length) await tx.courseFaq.createMany({ data: layout.faqs.map(row => ({ ...row, id: row.id ?? uuid(), courseId: data.name })) });
      }
    });
  } catch (error) {
    for (const url of uploaded) {
      try { await deleteFile(url); } catch { console.error("Course upload cleanup failed"); }
    }
    if (error instanceof PrismaClientKnownRequestError && error.code === "P2002") return fail("name", "Tên này đã tồn tại.");
    if (error instanceof PrismaClientKnownRequestError && error.code === "P2003") return fail("form", "Không thể lưu do dữ liệu liên quan không hợp lệ.");
    if (error instanceof Error && error.message === "COURSE_RENAME_UNSAFE") return fail("name", "Không thể đổi tên an toàn vì ràng buộc đăng ký chưa hỗ trợ cập nhật tên.");
    if (error instanceof Error && error.message === "COURSE_CONFLICT") return fail("form", "Dữ liệu đã thay đổi. Vui lòng tải lại trang.");
    console.error("Course save failed");
    return fail("form", "Không thể lưu khóa học. Vui lòng thử lại.");
  }
  // Cleanup and cache invalidation happen after commit and must not turn a
  // successful database write into a reported save failure.
  if (old) {
    const retained = new Set([data.thumbnail, ...data.gallery]);
    for (const url of Array.from(new Set([old.thumbnail, ...old.gallery]))) {
      if (!retained.has(url)) {
        try { await deleteFile(url); } catch { console.error("Course media cleanup failed"); }
      }
    }
  }
  try {
    revalidatePath("/admin/courses");
    revalidatePath("/courses");
    if (origin) revalidatePath(`/courses/${encodeURIComponent(origin)}`);
    revalidatePath(`/courses/${encodeURIComponent(data.name)}`);
  } catch { console.error("Course cache invalidation failed"); }
  redirect("/admin/courses");
};
export const courseDeleteAction = async (name: string) => {
  const session = await verifyToken();
  if (session.payload.role !== "ROOT" && session.payload.role !== "ADMIN") throw new Error("Unauthorized");
  const oldUrls = await db.course.findUnique({
    where: { name },
    select: { thumbnail: true, gallery: true },
  });
  if (oldUrls) {
    await deleteFile(oldUrls.thumbnail);
    for (let url of oldUrls.gallery) {
      await deleteFile(url);
    }
  }
  await db.course.delete({ where: { name } });
  revalidatePath("/admin/courses");
};

// News
export const newsSaveAction = async (_prevState: any, formData: FormData) => {
  const origin = formData.get("origin") as string;
  const data = Object.keys(newsSchema).reduce((obj, key) => Object.assign(obj, { [key]: formData.get(key) }), {}) as {
    [key in keyof typeof newsSchema]: string;
  };
  const issues = validateAll(data, newsSchema);
  if (issues.length) {
    return { issues };
  } else {
    try {
      if (origin) {
        if (data.thumbnail.startsWith("data:")) {
          const oldUrls = await db.news.findUnique({
            where: { title: origin },
            select: { thumbnail: true },
          });
          if (oldUrls) {
            await deleteFile(oldUrls.thumbnail);
            data.thumbnail = await uploadFile(`news/${data.title}.jpeg`, data.thumbnail);
          }
        }
        await db.news.update({ where: { title: origin }, data });
      } else {
        data.thumbnail = await uploadFile(`news/${data.title}.jpeg`, data.thumbnail);
        await db.news.create({ data });
      }
      revalidatePath("/admin/news");
      redirect("/admin/news");
    } catch (error) {
      if (error instanceof PrismaClientKnownRequestError && error.code === "P2002") {
        // Unique constraint error
        const issue: Issue = { path: "title", message: "Tiêu đề này đã tồn tại" };
        return { issues: [issue] };
      } else {
        throw error;
      }
    }
  }
};
export const newsDeleteAction = async (title: string) => {
  const oldUrls = await db.news.findUnique({ where: { title }, select: { thumbnail: true } });
  if (oldUrls) await deleteFile(oldUrls.thumbnail);
  await db.news.delete({ where: { title } });
  revalidatePath("/admin/news");
};

// Competition
export const competitionSaveAction = async (_prevState: any, formData: FormData) => {
  const origin = formData.get("origin") as string;
  const rawData = Object.keys(competitionSchema).reduce(
    (obj, key) => Object.assign(obj, { [key]: formData.get(key) }),
    {}
  ) as { [key in keyof typeof competitionSchema]: string };
  const issues = validateAll(rawData, competitionSchema);
  if (issues.length) {
    return { issues };
  } else {
    try {
      const data = { ...rawData, order: Number(rawData.order) };
      if (origin) {
        if (data.thumbnail.startsWith("data:")) {
          const oldUrls = await db.competition.findUnique({
            where: { title: origin },
            select: { thumbnail: true },
          });
          if (oldUrls) {
            await deleteFile(oldUrls.thumbnail);
            data.thumbnail = await uploadFile(`competitions/${data.title}.jpeg`, data.thumbnail);
          }
        }
        await db.competition.update({ where: { title: origin }, data });
      } else {
        data.thumbnail = await uploadFile(`competitions/${data.title}.jpeg`, data.thumbnail);
        await db.competition.create({ data });
      }
      revalidatePath("/admin/competitions");
      redirect("/admin/competitions");
    } catch (error) {
      if (error instanceof PrismaClientKnownRequestError && error.code === "P2002") {
        // Unique constraint error
        const issue: Issue = { path: "title", message: "Tiêu đề này đã tồn tại" };
        return { issues: [issue] };
      } else {
        throw error;
      }
    }
  }
};
export const competitionDeleteAction = async (title: string) => {
  const oldUrls = await db.competition.findUnique({ where: { title }, select: { thumbnail: true } });
  if (oldUrls) await deleteFile(oldUrls.thumbnail);
  await db.competition.delete({ where: { title } });
  revalidatePath("/admin/competitions");
};

// Contact
export const contactSaveAction = async (_prevState: any, formData: FormData) => {
  const origin = formData.get("origin") as string;
  const rawData = Object.keys(contactSchema).reduce(
    (obj, key) => Object.assign(obj, { [key]: formData.get(key) }),
    {}
  ) as { [key in keyof typeof contactSchema]: string };
  const issues = validateAll(rawData, contactSchema);
  if (issues.length) {
    return { issues };
  } else {
    try {
      const data = { ...rawData, order: Number(rawData.order) };
      if (origin) {
        await db.contact.update({ where: { title: origin }, data });
      } else {
        await db.contact.create({ data });
      }
      revalidatePath("/admin/contacts");
      redirect("/admin/contacts");
    } catch (error) {
      if (error instanceof PrismaClientKnownRequestError && error.code === "P2002") {
        // Unique constraint error
        const issue: Issue = { path: "title", message: "Từ khóa này đã tồn tại" };
        return { issues: [issue] };
      } else {
        throw error;
      }
    }
  }
};
export const contactDeleteAction = async (title: string) => {
  await db.contact.delete({ where: { title } });
  revalidatePath("/admin/contacts");
};

// Faq
export const faqSaveAction = async (_prevState: any, formData: FormData) => {
  const origin = formData.get("origin") as string;
  const rawData = Object.keys(faqSchema).reduce((obj, key) => Object.assign(obj, { [key]: formData.get(key) }), {}) as {
    [key in keyof typeof faqSchema]: string;
  };
  const issues = validateAll(rawData, faqSchema);
  if (issues.length) {
    return { issues };
  } else {
    try {
      const data = { ...rawData, order: Number(rawData.order) };
      if (origin) {
        await db.faq.update({ where: { question: origin }, data });
      } else {
        await db.faq.create({ data });
      }
      revalidatePath("/admin/faqs");
      redirect("/admin/faqs");
    } catch (error) {
      if (error instanceof PrismaClientKnownRequestError && error.code === "P2002") {
        // Unique constraint error
        const issue: Issue = { path: "question", message: "Từ khóa này đã tồn tại" };
        return { issues: [issue] };
      } else {
        throw error;
      }
    }
  }
};
export const faqDeleteAction = async (question: string) => {
  await db.faq.delete({ where: { question } });
  revalidatePath("/admin/faqs");
};

// Message
export const messageSaveAction = async (_prevData: any, formData: FormData) => {
  const data = Object.keys(messageSchema).reduce(
    (obj, key) => Object.assign(obj, { [key]: formData.get(key) }),
    {}
  ) as { [key in keyof typeof messageSchema]: string };
  const issues = validateAll(data, messageSchema);
  if (issues.length) {
    return { issues };
  } else {
    await db.message.create({ data });
    return { issues: [] };
  }
};
export const messageReadAction = async (id: string, read: boolean) => {
  await db.message.update({ where: { id }, data: { read } });
  revalidatePath("/admin/messages");
  redirect("/admin/messages");
};
export const messageDeleteAction = async (id: string) => {
  await db.message.delete({ where: { id } });
  revalidatePath("/admin/messages");
};

// Register
export const registerSaveAction = async (_prevData: any, formData: FormData) => {
  const data = Object.keys(registerSchema).reduce(
    (obj, key) => Object.assign(obj, { [key]: formData.get(key) }),
    {}
  ) as { [key in keyof typeof registerSchema]: string };
  const issues = validateAll(data, registerSchema);
  if (issues.length) {
    return { issues };
  } else {
    await db.register.create({ data: { ...data, dob: new Date(data.dob) } });
    return { issues: [] };
  }
};
export const registerReadAction = async (id: string, read: boolean) => {
  await db.register.update({ where: { id }, data: { read } });
  revalidatePath("/admin/registers");
  redirect("/admin/registers");
};
export const registerDeleteAction = async (id: string) => {
  await db.register.delete({ where: { id } });
  revalidatePath("/admin/registers");
};

// User
export const userSaveAction = async (_prevState: any, formData: FormData) => {
  const origin = formData.get("origin") as string;
  const data = Object.keys(userSchema).reduce((obj, key) => Object.assign(obj, { [key]: formData.get(key) }), {}) as {
    [key in keyof typeof userSchema]: string;
  };

  const issues =
    data.password || !origin
      ? validateAll(data, userSchema)
      : validateAll({ username: data.username, role: data.role }, userSchema);

  if (issues.length) {
    return { issues };
  } else {
    try {
      if (origin) {
        if (data.password) {
          data.password = await bcrypt.hash(data.password || "", 10);
        }
        await db.user.update({ where: { username: origin }, data: data as User });
      } else {
        data.password = await bcrypt.hash(data.password, 10);
        await db.user.create({ data: data as User });
      }
      revalidatePath("/admin/users");
      redirect("/admin/users");
    } catch (error) {
      if (error instanceof PrismaClientKnownRequestError && error.code === "P2002") {
        // Unique constraint error
        const issue: Issue = { path: "username", message: "Tải khoản này đã tồn tại" };
        return { issues: [issue] };
      } else {
        throw error;
      }
    }
  }
};
export const userDeleteAction = async (username: string) => {
  await db.user.delete({ where: { username } });
  revalidatePath("/admin/users");
};
export const changePasswordAction = async (_prevState: any, formData: FormData) => {
  const origin = formData.get("origin") as string;
  const data = Object.keys(changePasswordSchema).reduce(
    (obj, key) => Object.assign(obj, { [key]: formData.get(key) }),
    {}
  ) as {
    [key in keyof typeof changePasswordSchema]: string;
  };

  const issues = validateAll(data, changePasswordSchema);
  if (issues.length) {
    return { issues };
  } else if (data.password !== data.confirm) {
    const issue: Issue = { path: "confirm", message: "Xác nhận mật khẩu không khớp" };
    return { issues: [issue] };
  } else {
    const user = await db.user.findUnique({ where: { username: origin } });
    if (user) {
      const match = await bcrypt.compare(data.old, user.password);
      if (!match) {
        const issue: Issue = { path: "old", message: "Mật khẩu không chính xác" };
        return { issues: [issue] };
      } else {
        const password = await bcrypt.hash(data.password, 10);
        await db.user.update({ where: { username: origin }, data: { password } });
        redirect("/admin");
      }
    }
  }
};

// Auth
export const authenticateAction = async (_prevState: any, formData: FormData) => {
  const data = Object.keys(authSchema).reduce((obj, key) => Object.assign(obj, { [key]: formData.get(key) }), {}) as {
    [key in keyof typeof authSchema]: string;
  };

  const issues = validateAll(data, authSchema);
  if (issues.length) {
    return { issues };
  } else {
    const foundUser = await db.user.findUnique({ where: { username: data.username } });
    if (!foundUser) {
      const issue: Issue = { path: "username", message: "Tài khoản không tồn tại" };
      return { issues: [issue] };
    }
    const match = await bcrypt.compare(data.password, foundUser.password);
    if (!match) {
      const issue: Issue = { path: "password", message: "Mật khẩu không chính xác" };
      return { issues: [issue] };
    }
    await signToken({ username: foundUser.username, role: foundUser.role });
    redirect("/admin");
  }
};
