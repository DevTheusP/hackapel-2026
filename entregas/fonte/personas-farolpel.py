"""Gera somente a entrega opcional de personas.

python -m pip install reportlab==4.4.9
python entregas/fonte/personas-farolpel.py
"""

from pathlib import Path

from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfgen.canvas import Canvas
from reportlab.platypus import Paragraph

DESTINO = Path(__file__).resolve().parents[1] / "opcionais" / "personas-farolpel.pdf"
LARGURA, ALTURA = A4
MARINHO = "#0B1F3A"
AZUL = "#0B3D91"
LARANJA = "#F58220"

# Nome, perfil, fala ilustrativa, contexto e resposta do produto.
PERSONAS = [
    (
        "Dona Maria, 80 anos",
        "Moradora fora do digital",
        "Se a luz cair de noite, como é que eu vou pedir ajuda?",
        "Maria mora sozinha no Laranjal. De dia, vai de bengala até o portão "
        "para conversar com as vizinhas. No escuro, tem receio de descer os degraus. "
        "Como não usa celular, não recebe o alerta do temporal.",
        "Quando chega um aviso de falta de luz na área, o FarolPel cruza a região "
        "com os endereços aprovados e <b>abre um chamado de busca ativa</b> "
        "para que alguém vá até a casa de Maria, mesmo sem ela pedir.",
    ),
    (
        "Lúcia, 46 anos",
        "Vizinha que faz o cadastro",
        "E se eu estiver no trabalho quando a rua alagar?",
        "Lúcia trabalha numa padaria no Centro. Costuma passar na casa de Maria "
        "na volta, mas, quando a rua alaga, nem sempre consegue chegar. "
        "Um recado no grupo da rua pode se perder entre as mensagens.",
        "Com a autorização de Maria, Lúcia faz o <b>cadastro sem criar conta</b> "
        "no app e se oferece como contato de apoio. O endereço só entra "
        "na busca ativa após a aprovação da Defesa Civil.",
    ),
    (
        "Rita, 32 anos",
        "Voluntária da comunidade",
        "Se o sinal sumir, vou ter que escrever tudo de novo?",
        "Rita faz entregas de bicicleta e conhece bem o Laranjal. Nos mutirões, "
        "usa o celular para combinar as visitas. Já ficou sem sinal no caminho, "
        "sem conseguir dar retorno à equipe.",
        "Após a aprovação da Defesa Civil, Rita marca <b>“Eu vou”</b> e liga para Lúcia. "
        "Sem internet, consulta a rota e registra a visita. Maria ainda precisa de ajuda "
        "para sair. Rita marca <b>“Não resolvido”</b>. O app guarda o relato e o envia quando o sinal volta.",
    ),
    (
        "André, 41 anos",
        "Agente da Defesa Civil",
        "Quem ainda precisa de ajuda depois da visita?",
        "Na troca de plantão, André precisa explicar à próxima equipe o que ficou "
        "pendente. Uma mensagem dizendo “já fui lá” não esclarece se a moradora "
        "conseguiu sair de casa.",
        "Após a sincronização, o caso aparece na <b>fila de encaminhados</b>. "
        "No painel, André consulta a hora da visita e lê o relato para informar "
        "à equipe de plantão que Maria precisa de apoio para sair.",
    ),
    (
        "Paulo, 55 anos",
        "Morador que consulta a página pública",
        "O que foi resolvido na visita e o que ficou para a Defesa Civil?",
        "Paulo é comerciante no Laranjal e participa da associação de moradores. "
        "Quer levar um balanço à reunião, mas não sabe "
        "se as mensagens do grupo falam de uma casa ou de várias.",
        "Na <b>página de transparência</b>, compara por zona os casos resolvidos na visita "
        "e os casos encaminhados. A IA local redige o boletim com dados agregados, "
        "sem identificar moradores. O sistema confere números e zonas antes de publicar.",
    ),
]


def gerar():
    pdf = Canvas(str(DESTINO), pagesize=A4, invariant=True)
    pdf.setTitle("FarolPel | Descrição das personas")
    pdf.setAuthor("Equipe Quindim")

    def texto(conteudo, x, topo, largura, tamanho, entrelinha, cor=MARINHO,
              fonte="Helvetica"):
        estilo = ParagraphStyle("texto", fontName=fonte, fontSize=tamanho,
                                leading=entrelinha, textColor=HexColor(cor))
        bloco = Paragraph(conteudo, estilo)
        _, altura = bloco.wrap(largura, ALTURA)
        bloco.drawOn(pdf, x, ALTURA - topo - altura)
        return topo + altura

    texto("<b>FarolPel</b>", 38, 29, 150, 13, 16)
    pdf.setFillColor(HexColor(LARANJA))
    pdf.rect(38, ALTURA - 51, 46, 3, fill=1, stroke=0)
    texto("<b>Descrição das personas</b>", 38, 58, 500, 26, 31)
    texto("Busca ativa em Pelotas  /  Do cadastro à transparência pública",
          38, 94, 510, 11, 14, AZUL)

    for indice, (nome, perfil, fala, contexto, resposta) in enumerate(PERSONAS):
        topo = 122 + indice * 133
        if indice == 0:
            pdf.setFillColor(HexColor("#EEF3F9"))
            pdf.rect(28, ALTURA - topo - 133, LARGURA - 56, 133, fill=1, stroke=0)
            pdf.setFillColor(HexColor(LARANJA))
            pdf.rect(28, ALTURA - topo - 133, 3, 133, fill=1, stroke=0)
        elif indice > 1:
            pdf.setStrokeColor(HexColor("#C8D5E5"))
            pdf.line(38, ALTURA - topo, LARGURA - 38, ALTURA - topo)

        y = texto(f"<b>{nome}</b>", 38, topo + 19, 161, 14, 17)
        y = texto(perfil, 38, y + 3, 161, 10.5, 13, AZUL)
        fim_fala = texto(f"“{fala}”", 38, y + 11, 158, 11.5, 14.5,
                         MARINHO, "Helvetica-Oblique")
        y = texto(contexto, 213, topo + 18, LARGURA - 251, 10.5, 13.5)
        fim_texto = texto(resposta, 213, y + 5, LARGURA - 251, 10.5, 13.5)
        if max(fim_fala, fim_texto) > topo + 125:
            raise ValueError(f"Revise o espaço de {nome}: {fim_fala-topo}, {fim_texto-topo}")

    texto("Personas e falas fictícias para ilustrar o uso do FarolPel. "
          "As falas não foram coletadas em entrevistas.", 38, 797, 525, 9.5, 12, "#425873")
    pdf.save()


if __name__ == "__main__":
    gerar()
