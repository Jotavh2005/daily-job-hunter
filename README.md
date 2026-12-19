# Daily Job Hunter 1.2

Skill de Codex para encontrar hasta diez oportunidades recientes compatibles con el CV local. Usa [Career Ops](https://github.com/career-ops-hq/career-ops) para consultar empresas en paralelo. Codex complementa la búsqueda en portales públicos, contrasta requisitos y prepara un informe en el idioma elegido con enlaces, motivos y condiciones por revisar.

Eco usa un agente. Balanced y Deep amplían las búsquedas y permiten delegar cuando esté autorizado. Se priorizan las últimas 24 horas y se amplía hasta siete días. El resultado puede incluir menos de diez oportunidades. El acceso a cada portal depende de su disponibilidad y de los permisos de red.

## Instalación en PowerShell desde la copia Git local de 1.2

Necesitas Codex con acceso web, Git, Node.js 22.13+ de la rama 22 o 23.4+ y npm. Abre una carpeta de trabajo privada y vacía. Conserva la estructura indicada porque el script busca el motor con una ruta relativa.

```powershell

git clone --branch v1.2.0 "C:/ruta/daily-job-hunter" .agents/skills/daily-job-hunter
git clone https://github.com/career-ops-hq/career-ops.git herramientas-empleo/career-ops
Set-Location herramientas-empleo/career-ops
git checkout fac04c36edd8eb65fc9eb7819ba217ac9ca3ede1
npm ci
node doctor.mjs --json
Set-Location ../..
```

Si ya tienes Career Ops configurado en esa ruta, conserva tu instalación. Abre el proyecto en Codex y pídele que complete el onboarding de Career Ops con una copia local de tu CV. Revisa cargos, idiomas, países y salario. El diagnóstico debe indicar `onboardingNeeded: false` y no listar plantillas pendientes. Configura el navegador según la guía del motor si necesitas fuentes que lo requieran.

## Uso

Abre una sesión nueva de Codex en la raíz y escribe «Usa $daily-job-hunter en modo Eco con mi perfil de Career Ops». Para modificar las empresas revisa `scripts/boards.yml`. La versión 1.1 incorpora 32 fuentes corporativas internacionales y las fichas de 41 empleadores identificados en resultados de trabajo remoto de Computrabajo Venezuela el 19 de diciembre de 2026. El catálogo regional ayuda a priorizar las ofertas de las páginas consultadas. No se escanean por separado las 41 páginas ni se garantiza que cada empresa admita candidatos de Venezuela.

En Windows se requiere PowerShell 7 (pwsh) para el complemento regional. El escáner de Career Ops consulta empresas en paralelo y después el complemento regional revisa hasta 45 fichas con dos consultas simultáneas. El código 2 indica cobertura parcial. Revisa los errores en scan.json y regional.json antes de interpretar una lista vacía. Estas instantáneas se reemplazan con cada ejecución.

El informe separa sueldo fijo, comisiones, proyectos freelance y pago por confirmar. La revisión manual debe justificar la fuente directa, país, vigencia, remuneración y requisitos. El script comprueba la presencia de esas evidencias, no la veracidad de su contenido.

El contador local de Codex mide desde scan hasta report --save o finish. Lee los eventos de consumo del hilo actual en CODEX_HOME/sessions y escribe solo cifras y fechas en usage.jsonl junto al informe. La caché forma parte de la entrada. La diferencia entre los últimos contadores disponibles puede excluir la última respuesta e incluir otras tareas del mismo hilo. Si falta telemetría se guarda null. No equivale al importe facturado. Evita compartir la carpeta de informes.

Para probar los filtros y el escáner por separado desde la raíz del proyecto:

```powershell
node --test .agents/skills/daily-job-hunter/scripts/hunt.test.mjs
node .agents/skills/daily-job-hunter/scripts/hunt.mjs scan
```

El escáner devuelve candidatos. La revisión de requisitos y la búsqueda web las hace el agente. Para previsualizar un informe usa `node .agents/skills/daily-job-hunter/scripts/hunt.mjs report ruta.json` con el formato de [SKILL.md](SKILL.md). Añade `--save` para guardar el Markdown y actualizar el historial en `herramientas-empleo/career-ops/reports/daily-job-hunter/`.

## Privacidad y límites

Mantén CV, credenciales, informes y datos del candidato fuera del repositorio de la skill. No se envían postulaciones ni correos. La ejecución programada se configura por separado. La puntuación refleja afinidad con el perfil, sin predecir contrataciones.

## Perfiles internacionales · Worldwide profiles

Open the workspace in Codex. Complete Career Ops onboarding with your own CV, then ask in your language, for example “Use Daily Job Hunter to find on-site nursing jobs in Chicago, Illinois, in English.” The agent can search web sources for any country or occupation. Native board coverage varies. Confirm licenses and work authorization separately.

Crea una instalación independiente del motor por persona. En una instalación existente, define DJH_ENGINE con su ruta si el motor no está en la ruta estándar. El comando plan usa por defecto el país, zona, idioma de salida y cargos de config/profile.yml. Para personalizar la búsqueda, guarda un JSON privado en reports/daily-job-hunter/hunter-default.json del motor. Puedes seleccionar otro perfil con DJH_PROFILE y el fichero hunter-NOMBRE.json. Los perfiles alternativos separan informes e historial, pero comparten el CV del mismo motor.

Ejemplo para generar un plan de prueba sin iniciar una búsqueda ni tocar el perfil principal en una instalación nueva:

```powershell
$env:DJH_PROFILE='demo-us'
New-Item -ItemType Directory -Force herramientas-empleo/career-ops/reports/daily-job-hunter
Copy-Item .agents/skills/daily-job-hunter/scripts/us-example.json herramientas-empleo/career-ops/reports/daily-job-hunter/hunter-demo-us.json
node .agents/skills/daily-job-hunter/scripts/hunt.mjs plan
Remove-Item Env:DJH_PROFILE
```

| Campo | Uso |
|---|---|
| country, zone, locale | Residencia, zona IANA e idioma regional, por ejemplo Japón, Asia/Tokyo, ja-JP. |
| markets | Lista libre de ciudades, países o regiones. LATAM se expande en 21 mercados. |
| roles, languages | Listas de términos para el escáner e idiomas acreditados. Incluye sinónimos locales. |
| mode | remote, onsite, hybrid o any. |
| sources, extraQueries | Dominios y consultas públicas para Codex. El agente ejecuta la búsqueda web. |
| companies | Lista opcional que sustituye las 32 bolsas predeterminadas con URLs públicas de Greenhouse, Workable, Ashby o Lever. |
| preferences | Criterios relevantes para el agente. |
| venezuelaSales | Solo true para activar el módulo específico de ventas remotas desde Venezuela. |
| labels, countLabel | Cuatro etiquetas de pago en el orden de la guía y texto del contador para otros idiomas. |

El comando plan produce las consultas y active-boards.yml. El comando scan aplica palabras clave de la profesión a las bolsas configuradas. Una fuente mundial puede excluir países concretos. Cada oferta necesita revisión de residencia, autorización, idioma, antigüedad, modalidad y requisitos, según SKILL.md. Las ofertas de contenido adulto se excluyen del listado general.
