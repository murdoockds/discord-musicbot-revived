{
  description = "Discord-MusicBot (v5) + local Lavalink v3 dev shell";

  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";

  outputs = { self, nixpkgs }:
    let
      system = "x86_64-linux";
      pkgs = nixpkgs.legacyPackages.${system};
    in {
      devShells.${system}.default = pkgs.mkShell {
        # Node 22: oldest LTS still in nixpkgs (bot targets 16, runs fine on 22).
        # JDK 17: Lavalink 3.7.x runs on Java 11+.
        packages = [ pkgs.nodejs_22 pkgs.jdk17_headless pkgs.curl ];
      };
    };
}
