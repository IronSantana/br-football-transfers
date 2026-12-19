import { describe, expect, it } from "vitest";
import { readSigningHeadline } from "@/modules/curation/domain/signing-headline";

describe("readSigningHeadline", () => {
  it.each([
    "Vila Nova anuncia a contratação do zagueiro César Martins",
    "Coritiba anuncia contratação de Pedro Rocha",
    "Vila Nova anuncia o zagueiro César Martins",
    "Reforço! Kaká é o novo centroavante do Tigre",
    "Clube acerta com o atacante André Luís para 2027",
    "Bem-vindo, Lucas Barbosa!",
    "Oficial: Nuno Moreira é reforço do Vasco",
  ])("reads an arrival in %j", (title) => {
    expect(readSigningHeadline(title)?.direction).toBe("arrival");
  });

  it.each([
    "Volante deixa o clube após três temporadas",
    "Obrigado, Ralf! Volante se despede do Vila Nova",
    "Clube e atacante rescindem contrato em comum acordo",
    "Meia é emprestado ao Goiás até o fim de 2027",
  ])("reads a departure in %j", (title) => {
    expect(readSigningHeadline(title)?.direction).toBe("departure");
  });

  it.each([
    "Vila Nova renova contrato com o goleiro Dalberson",
    "Clube anuncia novo técnico para 2027",
    "Time feminino anuncia reforço para o Brasileirão",
    "Sub-20 contrata lateral para a Copinha",
    "Ingressos à venda para a estreia",
  ])("ignores %j", (title) => {
    expect(readSigningHeadline(title)).toBeNull();
  });

  it("guesses the player's name after their position", () => {
    expect(readSigningHeadline("Vila Nova anuncia a contratação do zagueiro César Martins")?.playerName).toBe("César Martins");
    expect(readSigningHeadline("Clube acerta com o atacante André Luís para 2027")?.playerName).toBe("André Luís");
    expect(readSigningHeadline("Coritiba anuncia contratação de Pedro Rocha")?.playerName).toBeNull();
  });
});
