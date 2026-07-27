const { writeFile } = require("fs/promises");

const API_URL = "https://jsonplaceholder.typicode.com/users";
const TIMEOUT_MS = 5000;

function clasificarError(error) {
  if (error.name === "AbortError") {
    return { tipo: "TIMEOUT", mensaje: `La peticion excedio ${TIMEOUT_MS}ms` };
  }

  if (error.message && error.message.includes("ENOTFOUND")) {
    return { tipo: "ERROR_DNS", mensaje: `Dominio no encontrado: ${error.message}` };
  }

  if (error.name === "TypeError" && error.message && error.message.includes("fetch")) {
    return { tipo: "ERROR_RED", mensaje: `Fallo de conexion: ${error.message}` };
  }

  if (error.name === "SyntaxError") {
    return { tipo: "JSON_MALFORMADO", mensaje: `Respuesta no es JSON valido: ${error.message}` };
  }

  if (error.status !== undefined) {
    return { tipo: "HTTP_ERROR", mensaje: `Codigo de estado: ${error.status} ${error.statusText || ""}` };
  }

  if (error.datosInesperados) {
    return { tipo: "DATOS_INESPERADOS", mensaje: error.message };
  }

  return { tipo: "ERROR_DESCONOCIDO", mensaje: error.message || String(error) };
}

async function main() {
  const tiempos = {};
  const errores = [];

  try {
    tiempos.inicio = performance.now();

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

    const response = await fetch(API_URL, { signal: controller.signal });
    tiempos.despuesFetch = performance.now();

    clearTimeout(timeoutId);

    if (!response.ok) {
      const err = new Error(`HTTP ${response.status}: ${response.statusText}`);
      err.status = response.status;
      err.statusText = response.statusText;
      throw err;
    }

    const data = await response.json();

    if (!Array.isArray(data) || data.length === 0) {
      const err = new Error("Se esperaba un array con usuarios, se recibio: " + typeof data);
      err.datosInesperados = true;
      throw err;
    }

    const usuarios = data.map((u) => ({
      name: u.name,
      email: u.email,
      city: u.address?.city ?? "N/A",
      company: u.company?.name ?? "N/A",
    }));

    tiempos.antesEscribir = performance.now();

    const salida = {
      source: API_URL,
      date: new Date().toISOString(),
      totalUsers: usuarios.length,
      users: usuarios,
    };

    await writeFile("resultados.json", JSON.stringify(salida, null, 2));
    tiempos.despuesEscribir = performance.now();

    console.log("-----Tiempos de ejecucion-----");
    console.log(`Peticion HTTP:       ${(tiempos.despuesFetch - tiempos.inicio).toFixed(3)} ms`);
    console.log(`Procesamiento datos: ${(tiempos.antesEscribir - tiempos.despuesFetch).toFixed(3)} ms`);
    console.log(`Escritura en disco:  ${(tiempos.despuesEscribir - tiempos.antesEscribir).toFixed(3)} ms`);
    console.log(`Total:               ${(tiempos.despuesEscribir - tiempos.inicio).toFixed(3)} ms`);

    console.log(`\nArchivo resultados.json generado con ${usuarios.length} usuarios.`);

  } catch (error) {
    const info = clasificarError(error);

    console.error(`\n[${info.tipo}] ${info.mensaje}`);

    if (tiempos.inicio !== undefined) {
      const ahora = performance.now();
      console.error(`Tiempo transcurrido antes del fallo: ${(ahora - tiempos.inicio).toFixed(3)} ms`);
    }

    errores.push({
      tipo: info.tipo,
      mensaje: info.mensaje,
      timestamp: new Date().toISOString(),
    });

    if (errores.length > 0) {
      await writeFile("errores.log", JSON.stringify(errores, null, 2)).catch(() => {});
    }

    process.exit(1);
  }
}

main();
