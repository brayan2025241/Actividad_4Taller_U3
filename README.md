# Actividad_4Taller_U3

Script que consume la API de JSONPlaceholder (https://jsonplaceholder.typicode.com/users), extrae name, email, city y company de cada usuario, y los guarda en resultados.json.

Usa fetch nativo de Node 18+, no tiene dependencias.

La peticion HTTP es siempre lo que mas tarda porque depende de la red. Procesar los datos con .map() es casi instantaneo, y escribir el archivo tarda menos de 1ms en un archivo tan pequeno.

Para probar los errores:

desconectar la red antes de correr el script
cambiar la URL por un dominio que no existe
bajar el timeout a 1ms
cambiar /users por /usuarios para forzar un 404