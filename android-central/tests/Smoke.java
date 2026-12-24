package br.com.thiaguinho.central;
import java.util.*;
public class Smoke {
 static int count=0;
 static void check(boolean x){if(!x)throw new AssertionError("assertion "+count);count++;}
 public static void main(String[] args){LiveGate g=new LiveGate();check(!g.accept("pre","a","me","assistente",true,"hi"));g.seed(List.of("old"));check(!g.accept("old","a","me","assistente",true,"old"));check(g.accept("new","a","me","assistente",true,"new"));check(!g.accept("new","a","me","assistente",true,"new"));check(!g.accept("self","me","me","assistente",true,"own"));check(!g.accept("human","h","me","gestor",true,"human"));check(!g.accept("paused","a","me","assistente",false,"paused"));check(!g.accept("image","a","me","assistente",true,"[IMAGEM]"));check(LiveGate.mention("@Muzi @thIAguinho").equals("Muzi"));check(LiveGate.wake("@thIAguinho olá"));check(!LiveGate.wake("@Muzi olá"));check(!LiveGate.wake("[AUTORIZAR] @thIAguinho"));System.out.println("PASS "+count+" checks");}}
