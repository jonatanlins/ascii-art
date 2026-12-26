{
  description = "A collection of real-time terminal ASCII & TrueColor art animations in pure zero-dependency Node.js";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixpkgs-unstable";
  };

  outputs =
    { self, nixpkgs }:
    let
      systems = [
        "x86_64-linux"
        "aarch64-linux"
        "x86_64-darwin"
        "aarch64-darwin"
      ];
      forAllSystems =
        f:
        nixpkgs.lib.genAttrs systems (
          system:
          f {
            inherit system;
            pkgs = nixpkgs.legacyPackages.${system};
          }
        );
    in
    {
      packages = forAllSystems (
        { pkgs, ... }:
        let
          ascii-art = pkgs.callPackage ./package.nix { };
        in
        {
          inherit ascii-art;
          default = ascii-art;
        }
      );

      apps = forAllSystems (
        { system, ... }:
        let
          pkg = self.packages.${system}.ascii-art;
          mkApp = bin: {
            type = "app";
            program = "${pkg}/bin/${bin}";
          };
        in
        {
          default = mkApp "ascii-art";
          ocean = mkApp "cli-ocean";
          fire = mkApp "cli-fire";
          rubiks-cube = mkApp "cli-rubiks-cube";
          cube = mkApp "cli-rubiks-cube";
          nitrosh = mkApp "nitrosh";
        }
      );

      devShells = forAllSystems (
        { pkgs, ... }:
        {
          default = pkgs.mkShellNoCC {
            packages = [ pkgs.nodejs ];
          };
        }
      );

      overlays.default = final: _prev: {
        ascii-art = final.callPackage ./package.nix { };
      };

      formatter = forAllSystems ({ pkgs, ... }: pkgs.nixfmt);
    };
}
