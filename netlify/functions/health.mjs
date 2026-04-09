export default async (req) => {
  return Response.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    version: "1.0.0",
  });
};
