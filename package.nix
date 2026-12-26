{
  lib,
  stdenvNoCC,
  nodejs,
  makeWrapper,
}:
let
  packageJson = lib.importJSON ./package.json;
in
stdenvNoCC.mkDerivation {
  pname = packageJson.name;
  version = packageJson.version;

  src = lib.fileset.toSource {
    root = ./.;
    fileset =
      lib.fileset.intersection
        (lib.fileset.unions [
          ./package.json
          ./bin
          ./shared
          ./projects
        ])
        (
          lib.fileset.fileFilter (
            file: file.hasExt "mjs" || file.hasExt "js" || file.name == "package.json"
          ) ./.
        );
  };

  nativeBuildInputs = [ makeWrapper ];
  nativeCheckInputs = [ nodejs ];

  dontBuild = true;
  doCheck = true;

  checkPhase = ''
    runHook preCheck
    ${packageJson.scripts.test}
    node bin/ascii-art.mjs --list
    node projects/ocean/bin/cli-ocean.mjs --benchmark 5 --seed 42
    node projects/nitrosh/bin/nitrosh.mjs --benchmark 5 --seed 42
    runHook postCheck
  '';

  installPhase = ''
    runHook preInstall

    mkdir -p "$out/lib/ascii-art" "$out/bin"
    cp -r package.json bin shared projects "$out/lib/ascii-art/"
    find "$out/lib/ascii-art" -type d \( -name test -o -name scripts \) -prune -exec rm -rf {} +

    ${lib.concatStringsSep "\n" (
      lib.mapAttrsToList (name: relPath: ''
        makeWrapper ${lib.getExe nodejs} "$out/bin/${name}" \
          --add-flags "$out/lib/ascii-art/${lib.removePrefix "./" relPath}"
      '') packageJson.bin
    )}

    runHook postInstall
  '';

  doInstallCheck = true;
  installCheckPhase = ''
    runHook preInstallCheck
    "$out/bin/ascii-art" --list
    "$out/bin/ascii-art" --help >/dev/null
    "$out/bin/cli-ocean" --benchmark 5 --seed 42
    "$out/bin/cli-fire" --help >/dev/null
    cube_out="$("$out/bin/cli-rubiks-cube" 2>&1 || true)"
    echo "$cube_out" | grep -q "needs an interactive terminal"
    "$out/bin/nitrosh" --help >/dev/null
    "$out/bin/nitrosh" --benchmark 5 --seed 42
    runHook postInstallCheck
  '';

  meta = {
    description = packageJson.description;
    homepage = "https://github.com/jonatanlins/ascii-art";
    license = lib.licenses.mit;
    mainProgram = "ascii-art";
    platforms = lib.platforms.all;
  };
}
