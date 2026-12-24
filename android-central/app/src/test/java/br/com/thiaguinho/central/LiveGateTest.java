package br.com.thiaguinho.central;
import org.junit.Test;import static org.junit.Assert.*;import java.util.*;
public class LiveGateTest {
 @Test public void onlyNewActiveAssistants(){LiveGate g=new LiveGate();assertFalse(g.accept("pre","a","me","assistente",true,"hi"));g.seed(Arrays.asList("old"));assertFalse(g.accept("old","a","me","assistente",true,"old"));assertTrue(g.accept("new","a","me","assistente",true,"new"));assertFalse(g.accept("new","a","me","assistente",true,"new"));assertFalse(g.accept("self","me","me","assistente",true,"own"));assertFalse(g.accept("user","u","me","gestor",true,"a"));assertFalse(g.accept("paused","a","me","assistente",false,"x"));}
 @Test public void mentions(){assertEquals("Muzi",LiveGate.mention("@Muzi @thIAguinho"));assertEquals("",LiveGate.mention("ola"));assertTrue(LiveGate.wake("@thIAguinho oi"));assertFalse(LiveGate.wake("@Muzi oi"));}
}
