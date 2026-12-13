import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";

const BACKEND_URL = (
  process.env.BACKEND_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

async function proxyRequest(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  const targetPath = path.join("/");
  const search = req.nextUrl.search;
  const targetUrl = `${BACKEND_URL}/api/${targetPath}${search}`;

  const { getToken } = await auth();
  const token = await getToken();

  const headers = new Headers();
  const contentType = req.headers.get("content-type");
  if (contentType) headers.set("content-type", contentType);

  if (token) {
    headers.set("authorization", `Bearer ${token}`);
  }

  const activeRole =
    req.headers.get("x-active-role") ||
    req.cookies.get("scl_active_role")?.value;
  if (activeRole) {
    headers.set("x-active-role", activeRole);
  }

  const hasBody = !["GET", "HEAD"].includes(req.method);
  const body = hasBody ? await req.text() : undefined;

  try {
    const backendRes = await fetch(targetUrl, {
      method: req.method,
      headers,
      body,
      cache: "no-store",
    });

    const resText = await backendRes.text();
    const resContentType = backendRes.headers.get("content-type") || "";
    if (!resContentType.includes("application/json")) {
      return NextResponse.json(
        {
          success: false,
          message: `Backend returned non-JSON response (${backendRes.status}). Check BACKEND_API_URL and Vercel Deployment Protection.`,
        },
        { status: backendRes.status >= 400 ? backendRes.status : 502 }
      );
    }

    const responseHeaders = new Headers();
    responseHeaders.set("content-type", "application/json");
    const xCache = backendRes.headers.get("x-cache");
    if (xCache) responseHeaders.set("x-cache", xCache);

    return new NextResponse(resText, {
      status: backendRes.status,
      headers: responseHeaders,
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        message:
          err instanceof Error
            ? `Backend proxy unreachable: ${err.message}`
            : "Backend proxy error",
      },
      { status: 502 }
    );
  }
}

export async function GET(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return proxyRequest(req, ctx);
}
export async function POST(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return proxyRequest(req, ctx);
}
export async function PUT(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return proxyRequest(req, ctx);
}
export async function PATCH(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return proxyRequest(req, ctx);
}
export async function DELETE(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return proxyRequest(req, ctx);
}
